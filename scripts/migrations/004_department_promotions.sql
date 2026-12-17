CREATE TABLE IF NOT EXISTS department_promotions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  department_id UUID NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(180) NOT NULL,
  description TEXT NOT NULL,
  kind VARCHAR(20) NOT NULL DEFAULT 'product' CHECK (kind IN ('product', 'service')),
  price_label VARCHAR(100),
  image_url VARCHAR(500),
  cloudinary_id VARCHAR(255),
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'removed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_department_promotions_department
  ON department_promotions(department_id, created_at DESC)
  WHERE status = 'active';
