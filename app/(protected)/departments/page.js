import Link from 'next/link';
import Image from 'next/image';
import { redirect } from 'next/navigation';
import { ArrowUpRight, Users } from 'lucide-react';
import { query } from '@/lib/db/db';
import { getSession } from '@/lib/auth';
import { Avatar, EmptyState, MemberPage } from '@/components/member-ui';

export default async function DepartmentsPage() {
  const session = await getSession();
  if (!session?.user?.id) redirect('/auth/signin');
  const { rows: departments } = await query(`
    SELECT d.id, d.name, d.slug, d.description, d.cover_image, d.visibility,
           u.name AS head_name, u.image AS head_image,
           (SELECT COUNT(*) FROM department_memberships dm WHERE dm.department_id = d.id)::int AS member_count,
           EXISTS (
             SELECT 1 FROM department_memberships dm
             WHERE dm.department_id = d.id AND dm.user_id = $1
           ) AS is_member
    FROM departments d
    LEFT JOIN users u ON u.id = d.head_id
    WHERE d.status = 'active'
      AND (
        d.visibility = 'public'
        OR (d.visibility = 'members_only' AND EXISTS (
          SELECT 1 FROM department_memberships dm
          WHERE dm.department_id = d.id AND dm.user_id = $1
        ))
        OR (d.visibility = 'private' AND (
          d.head_id = $1 OR EXISTS (
            SELECT 1 FROM department_memberships dm
            WHERE dm.department_id = d.id AND dm.user_id = $1
          )
        ))
      )
    ORDER BY d.name
  `, [session.user.id]);

  return (
    <MemberPage eyebrow="Belong & contribute" title="Departments" description="Meet the teams and communities making village life richer every day.">
      {departments.length ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {departments.map((department, index) => (
            <article key={department.id} className="group overflow-hidden rounded-3xl border border-[#e6ebe5] bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
              <div className={`relative h-36 overflow-hidden ${index % 3 === 0 ? 'bg-[#e9f0e9]' : index % 3 === 1 ? 'bg-[#f5eadc]' : 'bg-[#e9edf4]'}`}>
                {department.cover_image ? (
                  <Image src={department.cover_image} alt="" fill unoptimized sizes="(max-width: 640px) 100vw, 33vw" className="object-cover transition duration-300 group-hover:scale-[1.03]" />
                ) : (
                  <div className="absolute -bottom-12 -right-4 h-40 w-40 rounded-full border-[24px] border-white/50" aria-hidden="true" />
                )}
                <span className="absolute left-5 top-5 grid h-12 w-12 place-items-center rounded-2xl bg-white/90 text-[#3d7552] shadow-sm backdrop-blur">
                  <Users size={21} />
                </span>
              </div>
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-lg font-semibold text-[#26372c]">{department.name}</h2>
                  {department.is_member && <span className="rounded-full bg-[#edf5ef] px-2.5 py-1 text-[10px] font-semibold text-[#498160]">Member</span>}
                </div>
                <p className="mt-2 min-h-12 text-sm leading-6 text-[#77827a]">
                  {department.description || 'A place for members to learn, share, and make a difference together.'}
                </p>
                <div className="mt-5 flex items-center justify-between border-t border-[#edf0ed] pt-4">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Avatar src={department.head_image} name={department.head_name || department.name} size={30} />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-[#526258]">{department.head_name || 'Village team'}</p>
                      <p className="text-[11px] text-[#9aa39b]">{Number(department.member_count).toLocaleString()} members</p>
                    </div>
                  </div>
                  <Link href={`/departments/${department.slug}`} aria-label={`View ${department.name}`} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#edf5ef] text-[#498160] transition hover:bg-[#326447] hover:text-white">
                    <ArrowUpRight size={17} />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState icon={Users} title="Departments are on their way" description="Active village departments will appear here when they are available to your account." />
      )}
    </MemberPage>
  );
}
