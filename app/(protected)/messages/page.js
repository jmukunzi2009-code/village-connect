'use client';

import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import { useSession } from 'next-auth/react';
import { useSearchParams } from 'next/navigation';
import {
  Search, Send, ArrowLeft, Plus, RefreshCw, MessageCircle, ArrowRight,
  ImagePlus, Smile, X, Users, LoaderCircle, Clock, Sparkles,
} from 'lucide-react';
import { Suspense } from 'react';

function timeAgo(d) { const s=Math.floor((Date.now()-new Date(d))/1000); if(s<60)return 'now'; if(s<3600)return `${Math.floor(s/60)}m`; if(s<86400)return `${Math.floor(s/3600)}h`; return new Date(d).toLocaleDateString('en-US',{month:'short',day:'numeric'}); }

const emojis = ['😀', '😃', '😄', '😁', '😅', '😂', '🥹', '😊', '😍', '🥰', '😘', '😎', '🤩', '🥳', '🙌', '👏', '🙏', '✨', '❤️', '💚', '💛', '💐', '🎉', '🤗', '😢', '😭', '😮', '😌', '🤔', '🔥', '🌟', '🫶'];

function MemberRow({ person, startingChat, onStart }) {
  return (
    <button
      type="button"
      disabled={!person.can_message || startingChat}
      onClick={() => onStart(person)}
      className="group flex w-full items-center gap-3 px-5 py-3 text-left transition-colors hover:bg-[#f4f9f4] disabled:cursor-not-allowed dark:hover:bg-[#1b241f]"
    >
      <div className={`relative grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-full ring-2 ring-white transition group-hover:scale-105 dark:ring-[#151d19] ${person.can_message ? 'bg-[#edf5ef] text-[#326447] dark:bg-[#498160]/25 dark:text-[#8fd0ab]' : 'bg-[#f1f2f1] text-[#8a948c] dark:bg-[#1c2822] dark:text-[#7d8f84]'}`}>
        {person.image
          ? <Image src={person.image} alt="" width={44} height={44} className="h-full w-full object-cover" />
          : <span className="text-sm font-semibold">{person.name?.[0]?.toUpperCase() || '?'}</span>}
        {person.can_message && <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-[#3fbe6d] dark:border-[#151d19]" aria-hidden="true" />}
      </div>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-[#26372c] dark:text-[#e2eae4]">{person.name}</span>
        <span className="mt-0.5 block truncate text-[11px] text-[#8a948c] dark:text-[#8fa096]">
          {person.pending_invitation ? 'Invited · chat opens after first sign-in' : [person.position, person.account_type === 'STAFF' ? 'Staff' : 'Student'].filter(Boolean).join(' · ')}
        </span>
      </span>
      {person.can_message
        ? <MessageCircle size={16} className="shrink-0 text-[#498160] transition group-hover:scale-110 dark:text-[#8fd0ab]" aria-label={`Message ${person.name}`} />
        : <span className="shrink-0 rounded-full bg-[#f1f2f1] px-2 py-1 text-[9px] font-semibold uppercase tracking-wide text-[#849087] dark:bg-[#1c2822] dark:text-[#7d8f84]">Invited</span>}
    </button>
  );
}

function MessagesContent() {
  const { data: session } = useSession();
  const searchParams = useSearchParams();
  const [conversations, setConversations] = useState([]);
  const [activeChat, setActiveChat] = useState(searchParams.get('chat') || null);
  const [messages, setMessages] = useState([]);
  const [members, setMembers] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedContact, setSelectedContact] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [emojiPickerOpen, setEmojiPickerOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [membersLoading, setMembersLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [startingChat, setStartingChat] = useState(false);
  const [error, setError] = useState('');
  const messagesEnd = useRef(null);
  const searchInput = useRef(null);
  const imageInput = useRef(null);
  const composerInput = useRef(null);
  const pollRef = useRef(null);

  useEffect(() => {
    fetchConversations();
    fetchMembers();
    const memberRefresh = setInterval(() => fetchMembers(true), 15000);
    return () => {
      clearInterval(pollRef.current);
      clearInterval(memberRefresh);
    };
  }, []);

  useEffect(() => {
    if (activeChat) {
      fetchMessages(activeChat);
      pollRef.current = setInterval(() => fetchMessages(activeChat), 15000);
      return () => clearInterval(pollRef.current);
    }
  }, [activeChat]);

  useEffect(() => { messagesEnd.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);
  useEffect(() => () => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
  }, [imagePreview]);

  async function fetchConversations() {
    setError('');
    try {
      const res = await fetch('/api/conversations', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Could not load conversations.');
      setConversations(data.data);
    } catch (reason) {
      setError(reason.message || 'Could not load conversations.');
    } finally {
      setLoading(false);
    }
  }

  async function fetchMembers(silent = false) {
    if (!silent) setMembersLoading(true);
    try {
      const response = await fetch('/api/members', { cache: 'no-store' });
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.error || 'Could not load community members.');
      setMembers(payload.data);
    } catch (reason) {
      setError(reason.message || 'Could not load community members.');
    } finally {
      if (!silent) setMembersLoading(false);
    }
  }

  async function fetchMessages(chatId) {
    try {
      const res = await fetch(`/api/messages?conversationId=${encodeURIComponent(chatId)}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Could not load messages.');
      setMessages(data.data);
    } catch (reason) {
      setError(reason.message || 'Could not load messages.');
    }
  }

  const sendMessage = async (e) => {
    e.preventDefault();
    if ((!newMessage.trim() && !imageFile) || !activeChat || sending) return;
    setSending(true);
    setError('');
    try {
      let options;
      if (imageFile) {
        const formData = new FormData();
        formData.append('conversationId', activeChat);
        formData.append('content', newMessage.trim());
        formData.append('media', imageFile);
        options = { method: 'POST', body: formData };
      } else {
        options = {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ conversationId: activeChat, content: newMessage.trim() }),
        };
      }
      const res = await fetch('/api/messages', options);
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Message could not be sent.');
      setMessages((previous) => [...previous, {
        ...data.data,
        sender_id: session?.user?.id,
        sender_name: session?.user?.name,
        sender_image: session?.user?.image,
      }]);
      setNewMessage('');
      setImageFile(null);
      setImagePreview('');
      setEmojiPickerOpen(false);
      await fetchConversations();
    } catch (reason) {
      setError(reason.message || 'Message could not be sent.');
    } finally {
      setSending(false);
    }
  };

  const startChat = async (contact) => {
    if (!contact?.can_message || !contact.user_id || startingChat) return;
    setStartingChat(true);
    setError('');
    try {
      const res = await fetch('/api/conversations', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: contact.user_id }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Could not start this conversation.');
      setActiveChat(data.data.id);
      setSelectedContact(contact);
      await fetchConversations();
      setSearchQuery('');
    } catch (reason) {
      setError(reason.message || 'Could not start this conversation.');
    } finally {
      setStartingChat(false);
    }
  };

  const selectImage = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(file.type) || file.size > 8 * 1024 * 1024) {
      setError('Choose a JPG, PNG, GIF, or WebP image up to 8 MB.');
      return;
    }
    setError('');
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const addEmoji = (emoji) => {
    const input = composerInput.current;
    const start = input?.selectionStart ?? newMessage.length;
    const end = input?.selectionEnd ?? newMessage.length;
    const nextMessage = `${newMessage.slice(0, start)}${emoji}${newMessage.slice(end)}`;
    setNewMessage(nextMessage);
    requestAnimationFrame(() => {
      input?.focus();
      input?.setSelectionRange(start + emoji.length, start + emoji.length);
    });
  };

  const activeChatInfo = conversations.find(c => c.id === activeChat);
  const conversationUser = activeChatInfo?.other_user ? (typeof activeChatInfo.other_user === 'string' ? JSON.parse(activeChatInfo.other_user) : activeChatInfo.other_user) : null;
  const otherUser = conversationUser || selectedContact;
  const filteredMembers = members.filter((person) => {
    const term = searchQuery.trim().toLowerCase();
    return !term || [person.name, person.username, person.account_type, person.position]
      .some((value) => value?.toLowerCase().includes(term));
  });
  const availableMembers = filteredMembers.filter((person) => person.can_message);
  const invitedMembers = filteredMembers.filter((person) => !person.can_message);

  return (
    <div className="flex h-[calc(100svh-136px)] min-h-[360px] bg-[#f8faf8] dark:bg-[#0b110e] lg:h-screen">
      {/* Conversations List */}
      <div className={`flex w-full shrink-0 flex-col border-r border-[#e8ede8] bg-white dark:border-[#27332c] dark:bg-[#151d19] sm:w-80 lg:w-[360px] xl:w-[400px] ${activeChat ? 'hidden sm:flex' : 'flex'}`}>
        <div className="border-b border-[#edf0ed] p-5 dark:border-[#212b26] sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#bd873b]">Stay connected</p>
              <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#20372a] dark:text-[#e8efea] sm:text-3xl">Messages</h1>
            </div>
            <button type="button" aria-label="Find a member to message" title="New message" onClick={() => searchInput.current?.focus()} className="grid h-11 w-11 place-items-center rounded-xl bg-[#edf5ef] text-[#326447] transition hover:-translate-y-0.5 hover:bg-[#dfeee2] dark:bg-[#498160]/20 dark:text-[#8fd0ab] dark:hover:bg-[#498160]/30"><Plus size={21} /></button>
          </div>
          <div className="relative">
            <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 dark:text-[#7d8f84]" />
            <input ref={searchInput} id="message-member-search" aria-label="Search people to message" type="search" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search people..." className="w-full rounded-xl border border-[#e4e9e4] bg-[#f8faf8] py-3.5 pl-11 pr-4 text-sm text-[#26372c] outline-none transition placeholder:text-[#9aa39b] focus:border-vc-green focus:bg-white focus:ring-4 focus:ring-vc-green/10 dark:border-[#27332c] dark:bg-[#111815] dark:text-[#e2eae4] dark:placeholder:text-[#6f8077] dark:focus:bg-[#152019]" />
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {conversations.length > 0 && (
            <section className="border-b border-[#edf0ed] py-4 dark:border-[#212b26]">
              <div className="flex items-center justify-between px-5 pb-2">
                <h2 className="text-[10px] font-semibold uppercase tracking-[0.17em] text-[#89948b] dark:text-[#7d8f84]">Recent conversations</h2>
                {loading && <LoaderCircle size={14} className="animate-spin text-[#8a948c] dark:text-[#7d8f84]" aria-label="Refreshing conversations" />}
              </div>
              {conversations.map((conv) => {
              const other = conv.other_user ? (typeof conv.other_user === 'string' ? JSON.parse(conv.other_user) : conv.other_user) : null;
              return (
                <button key={conv.id} onClick={() => { setSelectedContact(other); setActiveChat(conv.id); }}
                  aria-current={activeChat === conv.id ? 'true' : undefined}
                  className={`flex w-full items-center gap-3 px-5 py-3.5 text-left transition-colors ${activeChat === conv.id ? 'bg-[#edf5ef] dark:bg-[#498160]/20' : 'hover:bg-[#f8faf8] dark:hover:bg-[#1b241f]'}`}>
                  <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full bg-vc-green/10 ring-2 ring-white dark:bg-[#498160]/25 dark:ring-[#151d19]">
                    {other?.image ? <Image src={other.image} alt="" width={48} height={48} className="rounded-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-vc-green font-semibold dark:text-[#8fd0ab]">{other?.name?.[0] || conv.name?.[0] || '?'}</div>}
                    {Number(conv.unread_count) > 0 && (
                      <span aria-label={`${conv.unread_count} unread messages`} className="absolute right-0 top-0 grid h-5 min-w-5 place-items-center rounded-full border-2 border-white bg-[#c7513c] px-1 text-[9px] font-bold text-white shadow-sm dark:border-[#151d19]">
                        {Number(conv.unread_count) > 99 ? '99+' : conv.unread_count}
                      </span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-baseline">
                      <p className={`truncate text-sm text-[#26372c] dark:text-[#e2eae4] ${Number(conv.unread_count) > 0 ? 'font-bold' : 'font-semibold'}`}>{other?.name || conv.name || 'Chat'}</p>
                      {conv.last_message_at && <span className="text-[10px] text-gray-400 shrink-0 ml-2 dark:text-[#7d8f84]">{timeAgo(conv.last_message_at)}</span>}
                    </div>
                    <p className={`truncate text-xs mt-0.5 ${Number(conv.unread_count) > 0 ? 'font-medium text-[#526258] dark:text-[#a9b8b0]' : 'text-gray-500 dark:text-[#8fa096]'}`}>{conv.last_message || 'Start a conversation'}</p>
                  </div>
                </button>
              );
              })}
            </section>
          )}

          <section aria-label="Community member directory" className="pb-4">
            <div className="flex items-center justify-between gap-3 px-5 pb-1 pt-5">
              <div>
                <h2 className="text-[10px] font-semibold uppercase tracking-[0.17em] text-[#89948b] dark:text-[#7d8f84]">People</h2>
                <p className="mt-1 text-xs text-[#9aa39b] dark:text-[#7d8f84]">{members.length.toLocaleString()} invited and active</p>
              </div>
              <Users size={17} className="text-[#7e9984] dark:text-[#6fae8b]" aria-hidden="true" />
            </div>

            {membersLoading ? (
              <p role="status" className="flex items-center gap-2 px-5 py-5 text-xs text-[#77827a] dark:text-[#8fa096]"><LoaderCircle size={15} className="animate-spin" /> Loading members…</p>
            ) : filteredMembers.length ? (
              <>
                {availableMembers.length > 0 && (
                  <div className="pt-2">
                    <p className="flex items-center gap-1.5 px-5 pb-1 text-[10px] font-semibold uppercase tracking-[0.17em] text-[#3f8a5c] dark:text-[#8fd0ab]">
                      <Sparkles size={12} aria-hidden="true" /> Ready to chat · {availableMembers.length}
                    </p>
                    {availableMembers.map((person) => (
                      <MemberRow key={person.id} person={person} startingChat={startingChat} onStart={startChat} />
                    ))}
                  </div>
                )}
                {invitedMembers.length > 0 && (
                  <div className="pt-3">
                    <p className="flex items-center gap-1.5 px-5 pb-1 text-[10px] font-semibold uppercase tracking-[0.17em] text-[#89948b] dark:text-[#7d8f84]">
                      <Clock size={12} aria-hidden="true" /> Joining soon · {invitedMembers.length}
                    </p>
                    {invitedMembers.map((person) => (
                      <MemberRow key={person.id} person={person} startingChat={startingChat} onStart={startChat} />
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="px-5 py-8 text-center">
                <p className="text-sm font-semibold text-[#526258] dark:text-[#a9b8b0]">{searchQuery ? 'No matching people' : 'No invited members yet'}</p>
                <p className="mt-1 text-xs leading-5 text-[#8a948c] dark:text-[#7d8f84]">{searchQuery ? 'Try another name or search term.' : 'Members added by an administrator appear here automatically.'}</p>
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Chat Area */}
      <div className={`flex min-w-0 flex-1 flex-col bg-[#f8faf8] dark:bg-[#0b110e] ${!activeChat ? 'hidden sm:flex' : 'flex'}`}>
        {activeChat ? (
          <>
            <div className="flex items-center gap-4 border-b border-[#e8ede8] bg-white px-5 py-4 dark:border-[#27332c] dark:bg-[#151d19] sm:px-7">
              <button onClick={() => setActiveChat(null)} className="p-1 sm:hidden"><ArrowLeft size={20} className="text-gray-600 dark:text-[#c3cfc8]" /></button>
              <div className="h-12 w-12 overflow-hidden rounded-full bg-vc-green/10 ring-2 ring-[#edf5ef] ring-offset-2 dark:bg-[#498160]/25 dark:ring-[#151d19] dark:ring-offset-[#0b110e]">
                {otherUser?.image ? <Image src={otherUser.image} alt="" width={40} height={40} className="rounded-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-vc-green font-semibold text-sm dark:text-[#8fd0ab]">{otherUser?.name?.[0] || '?'}</div>}
              </div>
              <div>
                <p className="text-base font-semibold text-[#26372c] dark:text-[#e2eae4]">{otherUser?.name || 'Chat'}</p>
                <p className="mt-0.5 text-xs text-gray-500 dark:text-[#8fa096]">{otherUser?.username ? `@${otherUser.username}` : 'Village member'}</p>
              </div>
              <button type="button" onClick={() => fetchMessages(activeChat)} aria-label="Refresh messages" title="Refresh messages" className="ml-auto grid h-10 w-10 place-items-center rounded-xl text-gray-500 transition hover:bg-[#f3f6f3] hover:text-vc-green dark:text-[#8fa096] dark:hover:bg-[#1b241f] dark:hover:text-[#8fd0ab]"><RefreshCw size={18} /></button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto bg-[#f8faf8] px-5 py-6 dark:bg-[#0b110e] sm:px-8 sm:py-8">
              {error && <p role="alert" className="mx-auto max-w-lg rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">{error}</p>}
              {messages.map(msg => {
                const isMine = msg.sender_id === session?.user?.id;
                return (
                  <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[86%] overflow-hidden rounded-2xl p-2.5 text-sm leading-6 sm:max-w-[70%] sm:p-3 ${isMine ? 'rounded-br-md bg-[#326447] text-white shadow-sm dark:bg-[#3a7a55]' : 'rounded-bl-md border border-[#e8ede8] bg-white text-[#354139] shadow-[0_4px_14px_rgba(27,57,38,0.04)] dark:border-[#27332c] dark:bg-[#151d19] dark:text-[#dfe8e1]'}`}>
                      {msg.media_url && msg.message_type === 'image' && (
                        <a href={msg.media_url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl">
                          <Image src={msg.media_url} alt={msg.content || `Image from ${msg.sender_name || 'community member'}`} width={480} height={360} unoptimized
                            className="max-h-[min(48svh,360px)] w-auto max-w-full rounded-xl object-contain" />
                        </a>
                      )}
                      {msg.content && <p className="whitespace-pre-wrap break-words px-2 pt-1">{msg.content}</p>}
                      <p className={`px-2 pt-1 text-[10px] ${isMine ? 'text-white/65' : 'text-gray-400 dark:text-[#7d8f84]'}`}>{timeAgo(msg.created_at)}</p>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEnd} />
            </div>

            <form onSubmit={sendMessage} className="border-t border-[#e8ede8] bg-white p-3 dark:border-[#27332c] dark:bg-[#151d19] sm:px-6 sm:py-4">
              {imagePreview && (
                <div className="mb-3 flex items-start gap-3 rounded-xl bg-[#f5f8f5] p-2.5 dark:bg-[#111815]">
                  <Image src={imagePreview} alt="Image ready to send" width={80} height={80} unoptimized className="h-20 w-20 rounded-lg object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#354139] dark:text-[#dfe8e1]">Photo attached</p>
                    <p className="mt-1 truncate text-[11px] text-[#8a948c] dark:text-[#7d8f84]">{imageFile?.name}</p>
                  </div>
                  <button type="button" onClick={() => { setImageFile(null); setImagePreview(''); }} aria-label="Remove attached photo" className="rounded-lg p-2 text-[#68746b] transition hover:bg-white hover:text-[#a94f2f] dark:text-[#8fa096] dark:hover:bg-[#1b241f] dark:hover:text-[#e8a888]"><X size={16} /></button>
                </div>
              )}
              {emojiPickerOpen && (
                <div className="mb-3 grid grid-cols-8 gap-1 rounded-2xl border border-[#e8ede8] bg-white p-2 shadow-lg dark:border-[#27332c] dark:bg-[#151d19] sm:grid-cols-10" aria-label="Choose an emoji">
                  {emojis.map((emoji) => (
                    <button key={emoji} type="button" onClick={() => addEmoji(emoji)} aria-label={`Add ${emoji}`} className="grid h-9 w-9 place-items-center rounded-lg text-xl transition hover:bg-[#edf5ef] dark:hover:bg-[#1b241f]">
                      {emoji}
                    </button>
                  ))}
                </div>
              )}
              <div className="flex items-center gap-2 sm:gap-3">
                <input ref={imageInput} type="file" accept="image/jpeg,image/png,image/gif,image/webp" onChange={selectImage} className="sr-only" />
                <button type="button" onClick={() => imageInput.current?.click()} aria-label="Attach an image" title="Attach an image" disabled={sending}
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-[#526258] transition hover:bg-[#edf5ef] hover:text-[#326447] disabled:opacity-50 dark:text-[#8fa096] dark:hover:bg-[#1b241f] dark:hover:text-[#8fd0ab]">
                  <ImagePlus size={19} />
                </button>
                <div className="relative">
                  <button type="button" onClick={() => setEmojiPickerOpen((open) => !open)} aria-label="Choose an emoji" aria-expanded={emojiPickerOpen} title="Choose an emoji"
                    className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl transition ${emojiPickerOpen ? 'bg-[#edf5ef] text-[#326447] dark:bg-[#1b241f] dark:text-[#8fd0ab]' : 'text-[#526258] hover:bg-[#edf5ef] hover:text-[#326447] dark:text-[#8fa096] dark:hover:bg-[#1b241f] dark:hover:text-[#8fd0ab]'}`}>
                    <Smile size={19} />
                  </button>
                </div>
                <input ref={composerInput} type="text" aria-label="Write a message" value={newMessage} onChange={(event) => setNewMessage(event.target.value)} placeholder="Write a message..." maxLength={2000}
                  className="min-w-0 flex-1 rounded-xl border border-[#e4e9e4] bg-[#f8faf8] px-3 py-3.5 text-sm text-[#26372c] outline-none transition placeholder:text-[#9aa39b] focus:border-vc-green focus:bg-white focus:ring-4 focus:ring-vc-green/10 dark:border-[#27332c] dark:bg-[#111815] dark:text-[#e2eae4] dark:placeholder:text-[#6f8077] dark:focus:bg-[#152019] sm:px-5" />
                <button type="submit" aria-label="Send message" disabled={(!newMessage.trim() && !imageFile) || sending}
                  className="group flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-vc-green px-3 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-vc-green-dark hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50 sm:px-4">
                  {sending ? <LoaderCircle size={17} className="animate-spin" /> : <Send size={17} />}
                  <span className="hidden sm:inline">{sending ? 'Sending' : 'Send'}</span>
                </button>
              </div>
            </form>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center px-6 py-12">
            <div className="max-w-md text-center">
              <span className="mx-auto grid h-20 w-20 place-items-center rounded-3xl border border-[#e5ece5] bg-white text-[#498160] shadow-sm dark:border-[#27332c] dark:bg-[#151d19] dark:text-[#8fd0ab]"><MessageCircle size={32} strokeWidth={1.5} /></span>
              <p className="mt-7 font-serif text-3xl text-[#20372a] dark:text-[#e8efea] sm:text-4xl">Make a connection</p>
              <p className="mx-auto mt-3 max-w-sm text-base leading-7 text-[#77827a] dark:text-[#a9b8b0]">Everyone added by an administrator shows up under <span className="font-semibold text-[#3f8a5c] dark:text-[#8fd0ab]">Ready to chat</span>. Tap a name to start talking right away.</p>
              <button type="button" onClick={() => searchInput.current?.focus()} className="mt-7 inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#326447] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#244e36] hover:shadow-md dark:bg-[#3a7a55] dark:hover:bg-[#458c63]">
                Find a member <ArrowRight size={16} />
              </button>
            </div>
          </div>
        )}
        {error && !activeChat && <p role="alert" className="m-4 rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">{error}</p>}
      </div>
    </div>
  );
}

export default function MessagesPage() {
  return <Suspense fallback={<div className="flex h-screen items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-2 border-gray-200 border-t-vc-green dark:border-[#27332c] dark:border-t-[#8fd0ab]" /></div>}><MessagesContent /></Suspense>;
}
