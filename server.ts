import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import {
  INITIAL_CATEGORIES,
  INITIAL_CMS,
  INITIAL_PRODUCTS,
  INITIAL_SHIPPING_RULES,
} from './src/data/seedData.ts';
import type {
  AdminRole,
  AuditLogEntry,
  CmsContent,
  InventoryLedgerEntry,
  InvoiceType,
  MemberUser,
  Order,
  OrderItemSnapshot,
  Product,
  ProductCategory,
  ShippingRegion,
  ShippingRule,
  TemperatureZone,
  UserRole,
} from './src/types/store.ts';

dotenv.config();
if (process.argv.includes('--production')) process.env.NODE_ENV = 'production';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface StoredUser extends MemberUser {
  passwordHash: string;
  passwordSalt: string;
}

interface SessionRecord {
  token: string;
  userId: string;
  createdAt: number;
}

interface StoreDatabase {
  categories: ProductCategory[];
  products: Product[];
  shippingRules: ShippingRule[];
  cms: CmsContent;
  users: StoredUser[];
  orders: Order[];
  inventoryLedger: InventoryLedgerEntry[];
  auditLogs: AuditLogEntry[];
  processedWebhookKeys: string[];
}

const STATE_FILE_PATH = path.resolve(process.env.STATE_FILE_PATH || path.join(__dirname, 'data', 'store.json'));
const UPLOADS_PATH = path.join(path.dirname(STATE_FILE_PATH), 'uploads');

function hashPassword(password: string, existingSalt?: string): { hash: string; salt: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash: derived, salt };
}

function verifyPassword(password: string, storedHash: string, salt: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(storedHash, 'hex');
  if (derived.length !== storedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(derived, storedBuf);
}

function makeId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

function createInitialDb(): StoreDatabase {
  const demoMemberPw = hashPassword(crypto.randomBytes(16).toString('hex'));
  const demoOwnerPw = hashPassword(crypto.randomBytes(16).toString('hex'));
  const demoOpsPw = hashPassword(crypto.randomBytes(16).toString('hex'));

  const seedTime = nowIso();
  const initialUsers: StoredUser[] = [
    {
      id: 'usr-demo-member',
      email: 'member.demo@example.tw',
      name: '林小美（示範會員）',
      phone: '0912-345-678',
      role: 'MEMBER',
      emailVerified: true,
      passwordHash: demoMemberPw.hash,
      passwordSalt: demoMemberPw.salt,
      addresses: [
        {
          id: 'addr-1',
          label: '住家（台北大安區）',
          recipientName: '林小美',
          phone: '0912-345-678',
          postalCode: '106',
          cityDistrict: '台北市大安區',
          streetAddress: '忠孝東路四段 100 號 5 樓（示範地址）',
          region: 'MAINLAND_NORMAL',
          isDefault: true,
        },
        {
          id: 'addr-2',
          label: '花蓮老家（偏遠示範區）',
          recipientName: '林爸爸',
          phone: '0922-111-222',
          postalCode: '977',
          cityDistrict: '花蓮縣富里鄉',
          streetAddress: '中山路 88 號（偏遠地區測試用）',
          region: 'MAINLAND_REMOTE',
          isDefault: false,
        },
      ],
      createdAt: seedTime,
    },
    {
      id: 'usr-demo-owner',
      email: 'owner.demo@example.tw',
      name: '陳店長（示範最高管理員）',
      phone: '02-0000-0000',
      role: 'STORE_OWNER',
      emailVerified: true,
      passwordHash: demoOwnerPw.hash,
      passwordSalt: demoOwnerPw.salt,
      addresses: [],
      createdAt: seedTime,
    },
    {
      id: 'usr-demo-ops',
      email: 'ops.demo@example.tw',
      name: '王倉管（示範營運人員）',
      phone: '02-0000-0001',
      role: 'OPERATIONS',
      emailVerified: true,
      passwordHash: demoOpsPw.hash,
      passwordSalt: demoOpsPw.salt,
      addresses: [],
      createdAt: seedTime,
    },
  ];

  const initialLedger: InventoryLedgerEntry[] = INITIAL_PRODUCTS.map((p) => ({
    id: makeId('inv'),
    productId: p.id,
    sku: p.sku,
    productName: p.name,
    delta: p.stock,
    balanceAfter: p.stock,
    reasonType: 'INITIAL_SEED',
    referenceId: 'SEED-V1',
    operatorEmail: 'system-seed',
    note: '初始化 15 項示範商品庫存',
    createdAt: seedTime,
  }));

  const sampleOrder: Order = {
    id: 'ord-demo-1001',
    orderNumber: 'DEMO-20261214-1001',
    memberId: 'usr-demo-member',
    memberEmail: 'member.demo@example.tw',
    temperature: 'FROZEN',
    items: [
      {
        productId: 'prod-01',
        slug: 'demo-ribeye-steak-300g',
        sku: 'DEMO-BF-001',
        productNameSnapshot: '【示範】原切肋眼牛排（固定單片）',
        specSnapshot: '300g ±10% / 單片真空包裝（待補實測淨重規範）',
        originSnapshot: '待確認產地（示範：美國或澳洲穀飼）',
        storageSnapshot: '冷凍 -18°C 以下保存（示範效期 180 天，依實品標示為準）',
        temperatureSnapshot: 'FROZEN',
        unitPriceTwdSnapshot: 680,
        quantity: 2,
        lineTotalTwd: 1360,
      },
    ],
    subtotalTwd: 1360,
    shippingFeeTwd: 200,
    remoteSurchargeTwd: 0,
    totalTwd: 1560,
    refundedAmountTwd: 0,
    paymentStatus: 'PAID',
    paymentMethodLabel: '信用卡單次付款（模擬成交示範）',
    gatewayTransactionId: 'SIM-TX-DEMO-1001',
    stockDeducted: true,
    invoice: {
      type: 'PERSONAL_MEMBER',
      status: 'ISSUED',
      invoiceNumber: 'AB-12345678（模擬字軌）',
      issuedAt: seedTime,
    },
    shipment: {
      status: 'PREPARING',
      carrier: '低溫冷凍宅配（待確認物流商）',
      trackingNumber: 'SIM-TRK-99001122',
      region: 'MAINLAND_NORMAL',
      regionLabel: '台灣本島一般區',
      recipientName: '林小美',
      phone: '0912-345-678',
      postalCode: '106',
      address: '台北市大安區忠孝東路四段 100 號 5 樓（示範地址）',
    },
    refunds: [],
    webhookLogs: [
      {
        id: makeId('wh'),
        idempotencyKey: 'SEED-WH-1001',
        transactionId: 'SIM-TX-DEMO-1001',
        eventType: 'SUCCESS',
        outcomeNote: '示範種子訂單完成付款核實、庫存扣減與模擬發票開立',
        ignoredAsDuplicate: false,
        receivedAt: seedTime,
      },
    ],
    note: '示範種子訂單（供測試快照價格保護與會員/後台查詢）',
    createdAt: seedTime,
    updatedAt: seedTime,
  };

  return {
    categories: structuredClone(INITIAL_CATEGORIES),
    products: structuredClone(INITIAL_PRODUCTS),
    shippingRules: structuredClone(INITIAL_SHIPPING_RULES),
    cms: structuredClone(INITIAL_CMS),
    users: initialUsers,
    orders: [sampleOrder],
    inventoryLedger: initialLedger,
    auditLogs: [
      {
        id: makeId('aud'),
        actorEmail: 'system-seed',
        actorRole: 'STORE_OWNER',
        action: 'INIT_DEMO_STORE',
        targetType: 'SYSTEM',
        targetId: 'SEED-V1',
        detail: '建立 15 項肉品示範資料、雙溫層配送規則與示範訂單',
        createdAt: seedTime,
      },
    ],
    processedWebhookKeys: ['SEED-WH-1001'],
  };
}

function loadDb(): StoreDatabase {
  try {
    if (fs.existsSync(STATE_FILE_PATH)) {
      const raw = fs.readFileSync(STATE_FILE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as StoreDatabase;
      if (parsed && Array.isArray(parsed.products) && parsed.products.length > 0) {
        return parsed;
      }
    }
  } catch (error) {
    throw new Error('無法讀取商店資料，請先檢查 data/store.json 或從備份還原。', { cause: error });
  }
  const initial = createInitialDb();
  saveDb(initial);
  return initial;
}

function saveDb(database: StoreDatabase): void {
  fs.mkdirSync(path.dirname(STATE_FILE_PATH), { recursive: true });
  const temporaryPath = `${STATE_FILE_PATH}.tmp`;
  fs.writeFileSync(temporaryPath, JSON.stringify(database, null, 2), 'utf8');
  fs.renameSync(temporaryPath, STATE_FILE_PATH);
}

let db: StoreDatabase = loadDb();
const sessions = new Map<string, SessionRecord>();

function sanitizeUser(u: StoredUser): MemberUser {
  const { passwordHash: _ph, passwordSalt: _ps, ...safe } = u;
  return safe;
}

function recordAudit(
  actor: MemberUser,
  action: string,
  targetType: string,
  targetId: string,
  detail: string
): void {
  db.auditLogs.unshift({
    id: makeId('aud'),
    actorEmail: actor.email,
    actorRole: actor.role,
    action,
    targetType,
    targetId,
    detail,
    createdAt: nowIso(),
  });
  if (db.auditLogs.length > 300) {
    db.auditLogs = db.auditLogs.slice(0, 300);
  }
}

function isAdminRole(role: UserRole): role is AdminRole {
  return role === 'STORE_OWNER' || role === 'OPERATIONS' || role === 'CS_STAFF';
}

interface AuthedRequest extends Request {
  currentUser?: StoredUser;
}

function attachAuth(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    const session = sessions.get(token);
    if (session) {
      const user = db.users.find((u) => u.id === session.userId);
      if (user) {
        req.currentUser = user;
      }
    }
  }
  next();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.currentUser) {
    res.status(401).json({ error: '請先登入會員帳號後再繼續操作。' });
    return;
  }
  next();
}

function requireAdmin(allowedRoles?: AdminRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    if (!req.currentUser) {
      res.status(401).json({ error: '請先登入管理員帳號。' });
      return;
    }
    if (!isAdminRole(req.currentUser.role)) {
      res.status(403).json({ error: '權限不足：僅限商店管理人員存取後台。' });
      return;
    }
    if (allowedRoles && !allowedRoles.includes(req.currentUser.role)) {
      res.status(403).json({ error: '您目前的角色權限無法執行此操作。' });
      return;
    }
    next();
  };
}

function calculateShipping(
  region: ShippingRegion,
  temperature: TemperatureZone,
  subtotalTwd: number
): {
  available: boolean;
  rule: ShippingRule | null;
  shippingFeeTwd: number;
  remoteSurchargeTwd: number;
  freeShippingRemainingTwd: number | null;
  blockReason?: string;
} {
  const rule =
    db.shippingRules.find((r) => r.region === region && r.temperature === temperature) ?? null;
  if (!rule || !rule.enabled) {
    return {
      available: false,
      rule,
      shippingFeeTwd: 0,
      remoteSurchargeTwd: 0,
      freeShippingRemainingTwd: null,
      blockReason: `目前「${rule ? rule.regionLabel : region}」尚未開通「${temperature === 'FROZEN' ? '冷凍 -18°C' : '冷藏 0–4°C'}」配送服務，依規範無可用配送方式時不可付款。`,
    };
  }

  const meetsFree =
    rule.freeThresholdTwd !== null && subtotalTwd >= rule.freeThresholdTwd;
  const shippingFeeTwd = meetsFree ? 0 : rule.baseFeeTwd;
  const remoteSurchargeTwd = rule.remoteSurchargeTwd;
  const freeShippingRemainingTwd =
    rule.freeThresholdTwd !== null && subtotalTwd < rule.freeThresholdTwd
      ? rule.freeThresholdTwd - subtotalTwd
      : null;

  return {
    available: true,
    rule,
    shippingFeeTwd,
    remoteSurchargeTwd,
    freeShippingRemainingTwd,
  };
}

function escapeCsvCell(value: unknown): string {
  const raw = String(value ?? '');
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

function getBaseUrl(req: Request): string {
  const appUrl = process.env.APP_URL;
  if (appUrl && /^https?:\/\//.test(appUrl) && !appUrl.includes('MY_APP_URL')) {
    return appUrl.replace(/\/+$/, '');
  }
  const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3000';
  return `${proto}://${host}`;
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '5mb' }));
  app.use(attachAuth);
  app.use((_req, res, next) => {
    if (process.env.ENABLE_INDEXING !== 'true') res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    next();
  });
  app.use('/uploads', express.static(UPLOADS_PATH, { dotfiles: 'deny' }));

  app.post('/api/admin/uploads', requireAdmin(['STORE_OWNER', 'OPERATIONS']), (req, res) => {
    const { dataUrl } = req.body;
    const match = typeof dataUrl === 'string' && /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) {
      res.status(400).json({ error: '請選擇 JPG、PNG 或 WebP 圖片。' });
      return;
    }
    const image = Buffer.from(match[2], 'base64');
    const validHeader = match[1] === 'jpeg' ? image.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))
      : match[1] === 'png' ? image.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))
      : image.subarray(0, 4).toString() === 'RIFF' && image.subarray(8, 12).toString() === 'WEBP';
    if (!validHeader || image.length > 3 * 1024 * 1024) {
      res.status(400).json({ error: '圖片格式無效或超過 3MB。' });
      return;
    }
    fs.mkdirSync(UPLOADS_PATH, { recursive: true });
    const filename = `${crypto.randomUUID()}.${match[1] === 'jpeg' ? 'jpg' : match[1]}`;
    fs.writeFileSync(path.join(UPLOADS_PATH, filename), image);
    res.status(201).json({ url: `/uploads/${filename}` });
  });

  // SEO: robots.txt & dynamic sitemap.xml
  app.get('/robots.txt', (req, res) => {
    if (process.env.ENABLE_INDEXING !== 'true') {
      res.type('text/plain').send('User-agent: *\nDisallow: /\n');
      return;
    }
    const base = getBaseUrl(req);
    const lines = [
      'User-agent: *',
      'Allow: /',
      'Allow: /products/',
      'Allow: /specs',
      'Disallow: /member',
      'Disallow: /checkout',
      'Disallow: /admin',
      'Disallow: /login',
      'Disallow: /api/',
      `Sitemap: ${base}/sitemap.xml`,
    ];
    res.type('text/plain; charset=utf-8').send(lines.join('\n'));
  });

  app.get('/sitemap.xml', (req, res) => {
    const base = getBaseUrl(req);
    const activeProducts = db.products.filter((p) => p.active);
    const urls = [
      { loc: `${base}/`, lastmod: db.cms.updatedAt },
      { loc: `${base}/specs`, lastmod: db.cms.updatedAt },
      ...activeProducts.map((p) => ({
        loc: `${base}/products/${encodeURIComponent(p.slug)}`,
        lastmod: p.updatedAt,
      })),
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${u.lastmod}</lastmod>
  </url>`
  )
  .join('\n')}
</urlset>`;
    res.type('application/xml; charset=utf-8').send(xml);
  });

  // Public Storefront Endpoints
  app.get('/api/store/bootstrap', (_req, res) => {
    res.json({
      categories: db.categories,
      products: db.products.filter((p) => p.active),
      shippingRules: db.shippingRules,
      cms: db.cms,
      integrationNotice: {
        auth: 'SIMULATED_ADAPTER',
        payment: 'SIMULATED_ADAPTER',
        invoice: 'SIMULATED_ADAPTER',
        logistics: 'PENDING_CONTRACT',
      },
    });
  });

  app.get('/api/store/products/:slug', (req, res) => {
    const product = db.products.find((p) => p.slug === req.params.slug && p.active);
    if (!product) {
      res.status(404).json({ error: '找不到此商品或商品已下架。' });
      return;
    }
    res.json({ product });
  });

  app.post('/api/shipping/calculate', (req, res) => {
    const { region, temperature, subtotalTwd } = req.body as {
      region?: ShippingRegion;
      temperature?: TemperatureZone;
      subtotalTwd?: number;
    };
    if (!region || !temperature || typeof subtotalTwd !== 'number' || subtotalTwd < 0) {
      res.status(400).json({ error: '配送試算參數無效。' });
      return;
    }
    const result = calculateShipping(region, temperature, subtotalTwd);
    res.json(result);
  });

  // Simulated Auth Endpoints (replaceable adapter)
  app.get('/api/auth/me', (req: AuthedRequest, res) => {
    if (!req.currentUser) {
      res.json({ user: null });
      return;
    }
    res.json({ user: sanitizeUser(req.currentUser) });
  });

  app.post('/api/auth/register', (req, res) => {
    const { email, password, name, phone } = req.body as {
      email?: string;
      password?: string;
      name?: string;
      phone?: string;
    };
    const cleanEmail = (email || '').trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      res.status(400).json({ error: '請輸入正確的 Email 格式。' });
      return;
    }
    if (!password || password.length < 8) {
      res.status(400).json({ error: '密碼長度需至少 8 個字元。' });
      return;
    }
    if (!name || !name.trim()) {
      res.status(400).json({ error: '請填寫會員姓名。' });
      return;
    }
    if (db.users.some((u) => u.email === cleanEmail)) {
      res.status(409).json({ error: '此 Email 已註冊過，請直接登入或重設密碼。' });
      return;
    }

    const { hash, salt } = hashPassword(password);
    const verificationToken = `SIM-VERIFY-${crypto.randomBytes(6).toString('hex')}`;
    const newUser: StoredUser = {
      id: makeId('usr'),
      email: cleanEmail,
      name: name.trim(),
      phone: (phone || '').trim(),
      role: 'MEMBER',
      emailVerified: false,
      verificationToken,
      passwordHash: hash,
      passwordSalt: salt,
      addresses: [],
      createdAt: nowIso(),
    };
    db.users.push(newUser);
    saveDb(db);

    const token = crypto.randomBytes(32).toString('hex');
    sessions.set(token, { token, userId: newUser.id, createdAt: Date.now() });

    res.status(201).json({
      token,
      user: sanitizeUser(newUser),
      simulatedVerificationToken: verificationToken,
      notice: '【模擬註冊流程】正式上線需串接寄信服務，目前直接於畫面提供模擬驗證連結。',
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body as { email?: string; password?: string };
    const cleanEmail = (email || '').trim().toLowerCase();
    const user = db.users.find((u) => u.email === cleanEmail);
    if (!user || !password || !verifyPassword(password, user.passwordHash, user.passwordSalt)) {
      res.status(401).json({ error: 'Email 或密碼不正確。' });
      return;
    }
    const token = crypto.randomBytes(32).toString('hex');
    sessions.set(token, { token, userId: user.id, createdAt: Date.now() });
    res.json({ token, user: sanitizeUser(user) });
  });

  // Preview/testing helper for simulated accounts (no hardcoded password in client)
  app.post('/api/auth/demo-session', (req, res) => {
    const { accountType } = req.body as { accountType?: 'MEMBER' | 'STORE_OWNER' | 'OPERATIONS' };
    let targetId = 'usr-demo-member';
    if (accountType === 'STORE_OWNER') {
      targetId = 'usr-demo-owner';
    } else if (accountType === 'OPERATIONS') {
      targetId = 'usr-demo-ops';
    }
    const user = db.users.find((u) => u.id === targetId);
    if (!user) {
      res.status(404).json({ error: '找不到示範帳號。' });
      return;
    }
    const token = crypto.randomBytes(32).toString('hex');
    sessions.set(token, { token, userId: user.id, createdAt: Date.now() });
    res.json({
      token,
      user: sanitizeUser(user),
      notice: '【模擬測試登入】僅供專案驗收預覽使用，非正式身分驗證服務。',
    });
  });

  app.post('/api/auth/verify-email', (req: AuthedRequest, res) => {
    const { email, token } = req.body as { email?: string; token?: string };
    const cleanEmail = (email || req.currentUser?.email || '').trim().toLowerCase();
    const user = db.users.find((u) => u.email === cleanEmail);
    if (!user) {
      res.status(404).json({ error: '找不到對應會員資料。' });
      return;
    }
    if (user.emailVerified) {
      res.json({ user: sanitizeUser(user), message: '信箱已完成驗證。' });
      return;
    }
    if (!token || user.verificationToken !== token) {
      res.status(400).json({ error: '驗證代碼無效或已過期。' });
      return;
    }
    user.emailVerified = true;
    user.verificationToken = undefined;
    saveDb(db);
    res.json({ user: sanitizeUser(user), message: 'Email 驗證成功（模擬流程）。' });
  });

  app.post('/api/auth/request-reset', (req, res) => {
    const { email } = req.body as { email?: string };
    const cleanEmail = (email || '').trim().toLowerCase();
    const user = db.users.find((u) => u.email === cleanEmail);
    if (!user) {
      res.json({
        message: '若該 Email 已註冊，系統已產生模擬重設代碼。',
      });
      return;
    }
    const resetToken = `SIM-RST-${crypto.randomBytes(5).toString('hex')}`;
    user.resetToken = resetToken;
    saveDb(db);
    res.json({
      message: '已產生模擬密碼重設代碼（正式上線將透過 Email 寄送）。',
      simulatedResetToken: resetToken,
    });
  });

  app.post('/api/auth/confirm-reset', (req, res) => {
    const { email, token, newPassword } = req.body as {
      email?: string;
      token?: string;
      newPassword?: string;
    };
    const cleanEmail = (email || '').trim().toLowerCase();
    const user = db.users.find((u) => u.email === cleanEmail);
    if (!user || !token || user.resetToken !== token) {
      res.status(400).json({ error: '重設代碼無效或不存在。' });
      return;
    }
    if (!newPassword || newPassword.length < 8) {
      res.status(400).json({ error: '新密碼長度需至少 8 個字元。' });
      return;
    }
    const { hash, salt } = hashPassword(newPassword);
    user.passwordHash = hash;
    user.passwordSalt = salt;
    user.resetToken = undefined;
    saveDb(db);
    res.json({ message: '密碼已重設完成，請使用新密碼登入。' });
  });

  app.post('/api/auth/logout', (req, res) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      sessions.delete(authHeader.slice(7).trim());
    }
    res.json({ ok: true });
  });

  // Member Profile & Addresses
  app.put('/api/member/profile', requireAuth, (req: AuthedRequest, res) => {
    const user = req.currentUser!;
    const { name, phone, addresses } = req.body as {
      name?: string;
      phone?: string;
      addresses?: MemberUser['addresses'];
    };
    if (typeof name === 'string' && name.trim()) {
      user.name = name.trim();
    }
    if (typeof phone === 'string') {
      user.phone = phone.trim();
    }
    if (Array.isArray(addresses)) {
      user.addresses = addresses.map((a) => ({
        id: a.id || makeId('addr'),
        label: String(a.label || '常用地址').trim(),
        recipientName: String(a.recipientName || '').trim(),
        phone: String(a.phone || '').trim(),
        postalCode: String(a.postalCode || '').trim(),
        cityDistrict: String(a.cityDistrict || '').trim(),
        streetAddress: String(a.streetAddress || '').trim(),
        region: a.region || 'MAINLAND_NORMAL',
        isDefault: Boolean(a.isDefault),
      }));
    }
    saveDb(db);
    res.json({ user: sanitizeUser(user) });
  });

  app.get('/api/member/orders', requireAuth, (req: AuthedRequest, res) => {
    const user = req.currentUser!;
    const orders = db.orders
      .filter((o) => o.memberId === user.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json({ orders });
  });

  // Order Creation & Idempotent Payment/Invoice Simulation
  app.post('/api/orders', requireAuth, (req: AuthedRequest, res) => {
    const user = req.currentUser!;
    const {
      items,
      temperature,
      shippingInfo,
      invoiceInfo,
      note,
    } = req.body as {
      items?: Array<{ productId: string; quantity: number }>;
      temperature?: TemperatureZone;
      shippingInfo?: {
        region: ShippingRegion;
        recipientName: string;
        phone: string;
        postalCode: string;
        address: string;
      };
      invoiceInfo?: {
        type: InvoiceType;
        carrierCode?: string;
        companyTaxId?: string;
        companyTitle?: string;
      };
      note?: string;
    };

    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: '購物車內沒有商品。' });
      return;
    }
    if (!temperature || (temperature !== 'FROZEN' && temperature !== 'CHILLED')) {
      res.status(400).json({ error: '請指定單一配送溫層（冷凍或冷藏）。' });
      return;
    }
    if (
      !shippingInfo ||
      !shippingInfo.recipientName?.trim() ||
      !shippingInfo.phone?.trim() ||
      !shippingInfo.postalCode?.trim() ||
      !shippingInfo.address?.trim()
    ) {
      res.status(400).json({ error: '請完整填寫收件人姓名、電話、郵遞區號與配送地址。' });
      return;
    }

    // Invoice validation
    if (!invoiceInfo || !invoiceInfo.type) {
      res.status(400).json({ error: '請選擇電子發票開立方式。' });
      return;
    }
    if (invoiceInfo.type === 'MOBILE_CARRIER') {
      const code = (invoiceInfo.carrierCode || '').trim().toUpperCase();
      if (!/^\/[0-9A-Z.+\-]{7}$/.test(code)) {
        res.status(400).json({ error: '手機條碼載具格式須為「/」開頭加 7 碼英數字或符號。' });
        return;
      }
    }
    if (invoiceInfo.type === 'COMPANY_TAX_ID') {
      const taxId = (invoiceInfo.companyTaxId || '').trim();
      if (!/^\d{8}$/.test(taxId)) {
        res.status(400).json({ error: '公司統一編號須為 8 碼數字。' });
        return;
      }
      if (!invoiceInfo.companyTitle?.trim()) {
        res.status(400).json({ error: '開立三聯統編發票請填寫公司抬頭。' });
        return;
      }
    }

    // Snapshot & stock + temperature check
    const snapshots: OrderItemSnapshot[] = [];
    let subtotalTwd = 0;

    for (const line of items) {
      const qty = Number(line.quantity);
      if (!Number.isInteger(qty) || qty <= 0) {
        res.status(400).json({ error: '購買數量須為正整數。' });
        return;
      }
      const prod = db.products.find((p) => p.id === line.productId && p.active);
      if (!prod) {
        res.status(400).json({ error: '部分商品已下架或不存在，請重新整理購物車。' });
        return;
      }
      if (prod.temperature !== temperature) {
        res.status(400).json({
          error: `「${prod.name}」為${prod.temperature === 'FROZEN' ? '冷凍' : '冷藏'}溫層，初版規定不同溫層須分開下單。`,
        });
        return;
      }
      if (prod.stock <= 0) {
        res.status(409).json({ error: `「${prod.name}」目前已售完（庫存 0），不可結帳。` });
        return;
      }
      if (qty > prod.stock) {
        res.status(409).json({
          error: `「${prod.name}」目前僅剩 ${prod.stock} 件，不可超賣（您欲購買 ${qty} 件）。`,
        });
        return;
      }

      const lineTotal = prod.priceTwd * qty;
      subtotalTwd += lineTotal;
      snapshots.push({
        productId: prod.id,
        slug: prod.slug,
        sku: prod.sku,
        productNameSnapshot: prod.name,
        specSnapshot: prod.spec,
        originSnapshot: prod.origin,
        storageSnapshot: prod.storageMethod,
        temperatureSnapshot: prod.temperature,
        unitPriceTwdSnapshot: prod.priceTwd,
        quantity: qty,
        lineTotalTwd: lineTotal,
      });
    }

    const shippingCalc = calculateShipping(shippingInfo.region, temperature, subtotalTwd);
    if (!shippingCalc.available || !shippingCalc.rule) {
      res.status(400).json({
        error: shippingCalc.blockReason || '此地區與溫層無可用配送方式，不可付款。',
      });
      return;
    }

    const totalTwd = subtotalTwd + shippingCalc.shippingFeeTwd + shippingCalc.remoteSurchargeTwd;
    const stamp = nowIso();
    const orderNumber = `ORD-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(
      1000 + Math.random() * 9000
    )}`;

    const newOrder: Order = {
      id: makeId('ord'),
      orderNumber,
      memberId: user.id,
      memberEmail: user.email,
      temperature,
      items: snapshots,
      subtotalTwd,
      shippingFeeTwd: shippingCalc.shippingFeeTwd,
      remoteSurchargeTwd: shippingCalc.remoteSurchargeTwd,
      totalTwd,
      refundedAmountTwd: 0,
      paymentStatus: 'PENDING',
      paymentMethodLabel: '信用卡單次付款（模擬待核實）',
      stockDeducted: false,
      invoice: {
        type: invoiceInfo.type,
        carrierCode:
          invoiceInfo.type === 'MOBILE_CARRIER'
            ? (invoiceInfo.carrierCode || '').trim().toUpperCase()
            : undefined,
        companyTaxId:
          invoiceInfo.type === 'COMPANY_TAX_ID' ? (invoiceInfo.companyTaxId || '').trim() : undefined,
        companyTitle:
          invoiceInfo.type === 'COMPANY_TAX_ID' ? (invoiceInfo.companyTitle || '').trim() : undefined,
        status: 'NOT_ISSUED',
      },
      shipment: {
        status: 'UNFULFILLED',
        carrier: shippingCalc.rule.carrierLabel,
        trackingNumber: '',
        region: shippingInfo.region,
        regionLabel: shippingCalc.rule.regionLabel,
        recipientName: shippingInfo.recipientName.trim(),
        phone: shippingInfo.phone.trim(),
        postalCode: shippingInfo.postalCode.trim(),
        address: shippingInfo.address.trim(),
      },
      refunds: [],
      webhookLogs: [],
      note: (note || '').trim(),
      createdAt: stamp,
      updatedAt: stamp,
    };

    db.orders.unshift(newOrder);
    saveDb(db);

    res.status(201).json({ order: newOrder });
  });

  // Simulated Payment Gateway Webhook (Idempotent, supports Success/Fail/Cancel/Timeout/Duplicate/Delayed + Invoice Failure)
  app.post('/api/payments/webhook-simulate', requireAuth, (req: AuthedRequest, res) => {
    const user = req.currentUser!;
    const {
      orderId,
      outcome,
      idempotencyKey,
      transactionId,
      simulateInvoiceFailure,
    } = req.body as {
      orderId?: string;
      outcome?: 'SUCCESS' | 'FAILED' | 'CANCELLED' | 'TIMEOUT' | 'DUPLICATE' | 'DELAYED';
      idempotencyKey?: string;
      transactionId?: string;
      simulateInvoiceFailure?: boolean;
    };

    const order = db.orders.find((o) => o.id === orderId);
    if (!order) {
      res.status(404).json({ error: '找不到對應訂單。' });
      return;
    }
    if (order.memberId !== user.id && !isAdminRole(user.role)) {
      res.status(403).json({ error: '無權限操作此訂單。' });
      return;
    }
    if (!outcome) {
      res.status(400).json({ error: '缺少模擬回調結果類型。' });
      return;
    }

    const effectiveKey =
      (idempotencyKey || '').trim() ||
      (outcome === 'DUPLICATE' && order.webhookLogs.length > 0
        ? order.webhookLogs[0].idempotencyKey
        : `SIM-WH-${order.id}-${outcome}-${Date.now()}`);
    const effectiveTxId =
      (transactionId || '').trim() || order.gatewayTransactionId || `SIM-TX-${order.orderNumber}`;
    const stamp = nowIso();

    // 1. Duplicate / Idempotency check
    if (outcome === 'DUPLICATE' || db.processedWebhookKeys.includes(effectiveKey)) {
      order.webhookLogs.unshift({
        id: makeId('wh'),
        idempotencyKey: effectiveKey,
        transactionId: effectiveTxId,
        eventType: 'DUPLICATE',
        outcomeNote:
          '【冪等防護生效】偵測到重複金流通知（相同 idempotencyKey），已安全忽略，未重複扣庫存、未重複開立發票或重複出貨。',
        ignoredAsDuplicate: true,
        receivedAt: stamp,
      });
      order.updatedAt = stamp;
      saveDb(db);
      res.json({
        order,
        idempotentIgnored: true,
        message: '重複通知已忽略，庫存與發票維持不重複處理。',
      });
      return;
    }

    db.processedWebhookKeys.push(effectiveKey);

    // 2. Non-success outcomes (FAILED / CANCELLED / TIMEOUT)
    if (outcome === 'FAILED' || outcome === 'CANCELLED' || outcome === 'TIMEOUT') {
      if (order.paymentStatus === 'PAID') {
        order.webhookLogs.unshift({
          id: makeId('wh'),
          idempotencyKey: effectiveKey,
          transactionId: effectiveTxId,
          eventType: outcome,
          outcomeNote: `收到 ${outcome} 通知，但訂單已核實付款成功，保留已付款狀態不退回。`,
          ignoredAsDuplicate: true,
          receivedAt: stamp,
        });
        saveDb(db);
        res.json({ order, message: '訂單已付款，略過非成功延遲通知。' });
        return;
      }
      order.paymentStatus =
        outcome === 'FAILED' ? 'FAILED' : outcome === 'CANCELLED' ? 'CANCELLED' : 'EXPIRED';
      order.webhookLogs.unshift({
        id: makeId('wh'),
        idempotencyKey: effectiveKey,
        transactionId: effectiveTxId,
        eventType: outcome,
        outcomeNote: `金流商核實結果為 ${outcome}，未扣減商品庫存，亦未開立電子發票。`,
        ignoredAsDuplicate: false,
        receivedAt: stamp,
      });
      order.updatedAt = stamp;
      saveDb(db);
      res.json({ order, message: `付款狀態更新為 ${order.paymentStatus}（未扣庫存）。` });
      return;
    }

    // 3. Delayed notification arriving after FAILED/CANCELLED/EXPIRED
    if (
      outcome === 'DELAYED' ||
      (outcome === 'SUCCESS' &&
        (order.paymentStatus === 'CANCELLED' ||
          order.paymentStatus === 'EXPIRED' ||
          order.paymentStatus === 'FAILED'))
    ) {
      order.paymentStatus = 'DELAYED_CONFLICT';
      order.gatewayTransactionId = effectiveTxId;
      order.webhookLogs.unshift({
        id: makeId('wh'),
        idempotencyKey: effectiveKey,
        transactionId: effectiveTxId,
        eventType: 'DELAYED',
        outcomeNote:
          '【延遲成功通知衝突處理】訂單原已逾時/取消/失敗，卻收到金流延遲成功通知；系統標記為「延遲通知待人工確認」，避免在未重檢庫存下自動超賣或自動出貨。',
        ignoredAsDuplicate: false,
        receivedAt: stamp,
      });
      order.updatedAt = stamp;
      saveDb(db);
      res.json({
        order,
        message: '已記錄延遲通知衝突，請店家於後台檢查庫存或辦理退款。',
      });
      return;
    }

    // 4. SUCCESS payment confirmation
    if (order.paymentStatus === 'PAID') {
      order.webhookLogs.unshift({
        id: makeId('wh'),
        idempotencyKey: effectiveKey,
        transactionId: effectiveTxId,
        eventType: 'DUPLICATE',
        outcomeNote: '訂單先前已完成付款核實，重複成功通知已忽略（不重複扣庫存與開票）。',
        ignoredAsDuplicate: true,
        receivedAt: stamp,
      });
      saveDb(db);
      res.json({ order, idempotentIgnored: true, message: '訂單已付款，略過重複處理。' });
      return;
    }

    // Verify stock one more time before deducting
    for (const snap of order.items) {
      const prod = db.products.find((p) => p.id === snap.productId);
      if (!prod || prod.stock < snap.quantity) {
        order.paymentStatus = 'DELAYED_CONFLICT';
        order.gatewayTransactionId = effectiveTxId;
        order.webhookLogs.unshift({
          id: makeId('wh'),
          idempotencyKey: effectiveKey,
          transactionId: effectiveTxId,
          eventType: 'DELAYED',
          outcomeNote: `付款通知到達時「${snap.productNameSnapshot}」庫存不足（現餘 ${prod ? prod.stock : 0}），已阻擋超賣並轉人工退款處理。`,
          ignoredAsDuplicate: false,
          receivedAt: stamp,
        });
        order.updatedAt = stamp;
        saveDb(db);
        res.status(409).json({ order, error: '庫存不足，已標記衝突避免超賣，請由後台辦理退款。' });
        return;
      }
    }

    // Deduct stock atomically and log ledger
    if (!order.stockDeducted) {
      for (const snap of order.items) {
        const prod = db.products.find((p) => p.id === snap.productId)!;
        prod.stock -= snap.quantity;
        prod.updatedAt = stamp;
        db.inventoryLedger.unshift({
          id: makeId('inv'),
          productId: prod.id,
          sku: prod.sku,
          productName: prod.name,
          delta: -snap.quantity,
          balanceAfter: prod.stock,
          reasonType: 'ORDER_DEDUCT',
          referenceId: order.orderNumber,
          operatorEmail: 'payment-webhook-sim',
          note: `模擬金流核實成功扣減庫存（交易編號 ${effectiveTxId}）`,
          createdAt: stamp,
        });
      }
      order.stockDeducted = true;
    }

    order.paymentStatus = 'PAID';
    order.gatewayTransactionId = effectiveTxId;
    order.paymentMethodLabel = '信用卡單次付款（模擬核實成功）';
    order.shipment.status = 'PREPARING';

    // Issue simulated E-Invoice (or simulate failure)
    if (simulateInvoiceFailure) {
      order.invoice.status = 'ISSUE_FAILED';
      order.invoice.failureReason =
        '【模擬發票開立失敗】加值中心連線逾時或字軌配號忙碌（Error 504），可於後台查詢與重試開立。';
    } else {
      order.invoice.status = 'ISSUED';
      order.invoice.invoiceNumber = `SIM-${Math.floor(10000000 + Math.random() * 89999999)}`;
      order.invoice.issuedAt = stamp;
      order.invoice.failureReason = undefined;
    }

    order.webhookLogs.unshift({
      id: makeId('wh'),
      idempotencyKey: effectiveKey,
      transactionId: effectiveTxId,
      eventType: 'SUCCESS',
      outcomeNote: simulateInvoiceFailure
        ? '金流核實成功並扣減庫存；模擬發票開立失敗，已留存異常原因供後台重試。'
        : '金流核實成功、扣減庫存並開立模擬電子發票。',
      ignoredAsDuplicate: false,
      receivedAt: stamp,
    });
    order.updatedAt = stamp;
    saveDb(db);

    res.json({ order, message: '模擬金流核實處理完成。' });
  });

  // =========================================================================
  // ADMIN BACKEND ROUTES (Server-side RBAC enforced)
  // =========================================================================
  app.get('/api/admin/overview', requireAdmin(), (_req, res) => {
    res.json({
      categories: db.categories,
      products: db.products,
      shippingRules: db.shippingRules,
      cms: db.cms,
      orders: db.orders,
      inventoryLedger: db.inventoryLedger.slice(0, 150),
      auditLogs: db.auditLogs.slice(0, 150),
      members: db.users.map(sanitizeUser),
    });
  });

  // Product create / update
  app.put('/api/admin/products/:id', requireAdmin(['STORE_OWNER', 'OPERATIONS']), (req: AuthedRequest, res) => {
    const prod = db.products.find((p) => p.id === req.params.id);
    if (!prod) {
      res.status(404).json({ error: '找不到商品。' });
      return;
    }
    const patch = req.body as Partial<Product>;
    if (typeof patch.name === 'string' && patch.name.trim()) prod.name = patch.name.trim();
    if (typeof patch.slug === 'string' && patch.slug.trim()) prod.slug = patch.slug.trim();
    if (typeof patch.categoryId === 'string') {
      const cat = db.categories.find((c) => c.id === patch.categoryId);
      if (cat) {
        prod.categoryId = cat.id;
        prod.categoryName = cat.name;
      }
    }
    if (patch.temperature === 'FROZEN' || patch.temperature === 'CHILLED') {
      prod.temperature = patch.temperature;
    }
    if (typeof patch.spec === 'string') prod.spec = patch.spec.trim();
    if (typeof patch.priceTwd === 'number' && Number.isFinite(patch.priceTwd) && patch.priceTwd > 0) {
      prod.priceTwd = Math.round(patch.priceTwd);
    }
    if (typeof patch.origin === 'string') prod.origin = patch.origin.trim();
    if (typeof patch.storageMethod === 'string') prod.storageMethod = patch.storageMethod.trim();
    if (typeof patch.active === 'boolean') prod.active = patch.active;
    if (typeof patch.imageUrl === 'string') {
      const trimmedUrl = patch.imageUrl.trim();
      if (!trimmedUrl || trimmedUrl.startsWith('/') || /^https?:\/\//i.test(trimmedUrl)) {
        prod.imageUrl = trimmedUrl;
        prod.photoStatus = trimmedUrl ? 'DEMO_PHOTO' : 'PENDING_SHOOT';
      }
    }
    if (typeof patch.imageAlt === 'string') prod.imageAlt = patch.imageAlt.trim();
    if (typeof patch.description === 'string') prod.description = patch.description.trim();
    if (typeof patch.cookingTip === 'string') prod.cookingTip = patch.cookingTip.trim();
    if (typeof patch.seoTitle === 'string') prod.seoTitle = patch.seoTitle.trim();
    if (typeof patch.seoDescription === 'string') prod.seoDescription = patch.seoDescription.trim();
    if (typeof patch.canonicalPath === 'string') prod.canonicalPath = patch.canonicalPath.trim();

    prod.updatedAt = nowIso();
    recordAudit(
      sanitizeUser(req.currentUser!),
      'UPDATE_PRODUCT',
      'PRODUCT',
      prod.id,
      `更新商品「${prod.name}」售價 NT$ ${prod.priceTwd}（已成立訂單維持歷史快照不變）`
    );
    saveDb(db);
    res.json({ product: prod });
  });

  app.post('/api/admin/products', requireAdmin(['STORE_OWNER', 'OPERATIONS']), (req: AuthedRequest, res) => {
    const body = req.body as Partial<Product>;
    if (!body.name?.trim() || !body.sku?.trim() || !body.priceTwd || body.priceTwd <= 0) {
      res.status(400).json({ error: '請填寫品名、SKU 與有效售價。' });
      return;
    }
    const cat = db.categories.find((c) => c.id === body.categoryId) || db.categories[0];
    const slug =
      (body.slug || '').trim() ||
      `item-${Date.now().toString(36)}`;
    const stamp = nowIso();
    const newProd: Product = {
      id: makeId('prod'),
      slug,
      sku: body.sku.trim(),
      name: body.name.trim(),
      categoryId: cat.id,
      categoryName: cat.name,
      temperature: body.temperature === 'CHILLED' ? 'CHILLED' : 'FROZEN',
      spec: (body.spec || '規格待補').trim(),
      priceTwd: Math.round(body.priceTwd),
      isDemoPrice: Boolean(body.isDemoPrice ?? true),
      origin: (body.origin || '待確認產地').trim(),
      storageMethod: (body.storageMethod || '冷凍 -18°C 以下保存（待補）').trim(),
      stock: Math.max(0, Math.round(Number(body.stock || 0))),
      active: body.active ?? true,
      isDemo: true,
      photoStatus: body.imageUrl?.trim() ? 'DEMO_PHOTO' : 'PENDING_SHOOT',
      imageUrl: (body.imageUrl || '').trim(),
      imageAlt: (body.imageAlt || `${body.name.trim()} 商品圖片`).trim(),
      cutIllustrationKey: 'beef_ribeye',
      description: (body.description || '商品介紹待補').trim(),
      cookingTip: (body.cookingTip || '料理建議待補').trim(),
      seoTitle: `${body.name.trim()}｜${db.cms.brandName}`,
      seoDescription: (body.description || '固定包裝肉品').slice(0, 120),
      canonicalPath: `/products/${slug}`,
      updatedAt: stamp,
    };
    db.products.push(newProd);
    if (newProd.stock > 0) {
      db.inventoryLedger.unshift({
        id: makeId('inv'),
        productId: newProd.id,
        sku: newProd.sku,
        productName: newProd.name,
        delta: newProd.stock,
        balanceAfter: newProd.stock,
        reasonType: 'ADMIN_ADJUST',
        referenceId: 'NEW-PRODUCT',
        operatorEmail: req.currentUser!.email,
        note: '新增商品初始庫存',
        createdAt: stamp,
      });
    }
    recordAudit(sanitizeUser(req.currentUser!), 'CREATE_PRODUCT', 'PRODUCT', newProd.id, `新增商品 ${newProd.name}`);
    saveDb(db);
    res.status(201).json({ product: newProd });
  });

  // Inventory adjustment
  app.post('/api/admin/inventory/adjust', requireAdmin(['STORE_OWNER', 'OPERATIONS']), (req: AuthedRequest, res) => {
    const { productId, delta, note } = req.body as {
      productId?: string;
      delta?: number;
      note?: string;
    };
    const prod = db.products.find((p) => p.id === productId);
    if (!prod) {
      res.status(404).json({ error: '找不到商品。' });
      return;
    }
    if (typeof delta !== 'number' || !Number.isInteger(delta) || delta === 0) {
      res.status(400).json({ error: '庫存異動數量須為非零整數。' });
      return;
    }
    const nextStock = prod.stock + delta;
    if (nextStock < 0) {
      res.status(400).json({ error: `庫存不可調整為負數（目前僅剩 ${prod.stock}）。` });
      return;
    }
    const stamp = nowIso();
    prod.stock = nextStock;
    prod.updatedAt = stamp;
    const entry: InventoryLedgerEntry = {
      id: makeId('inv'),
      productId: prod.id,
      sku: prod.sku,
      productName: prod.name,
      delta,
      balanceAfter: nextStock,
      reasonType: 'ADMIN_ADJUST',
      referenceId: 'MANUAL',
      operatorEmail: req.currentUser!.email,
      note: (note || '後台手動調整庫存').trim(),
      createdAt: stamp,
    };
    db.inventoryLedger.unshift(entry);
    recordAudit(
      sanitizeUser(req.currentUser!),
      'ADJUST_INVENTORY',
      'PRODUCT',
      prod.id,
      `${prod.name} 異動 ${delta > 0 ? `+${delta}` : delta}，現餘 ${nextStock}`
    );
    saveDb(db);
    res.json({ product: prod, ledgerEntry: entry });
  });

  // Order Cancel & Full/Partial Refund + Invoice Void/Allowance/Manual
  app.post('/api/admin/orders/:id/refund', requireAdmin(['STORE_OWNER', 'OPERATIONS', 'CS_STAFF']), (req: AuthedRequest, res) => {
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: '找不到訂單。' });
      return;
    }
    const {
      refundType,
      amountTwd,
      reason,
      restoreStock,
      invoiceAction,
    } = req.body as {
      refundType?: 'FULL' | 'PARTIAL' | 'CANCEL_UNPAID';
      amountTwd?: number;
      reason?: string;
      restoreStock?: boolean;
      invoiceAction?: 'VOID' | 'ALLOWANCE' | 'MANUAL' | 'NONE';
    };
    const stamp = nowIso();

    if (refundType === 'CANCEL_UNPAID') {
      if (order.paymentStatus === 'PAID' || order.paymentStatus === 'PARTIALLY_REFUNDED') {
        res.status(400).json({ error: '已付款訂單請使用全額或部分退款流程。' });
        return;
      }
      order.paymentStatus = 'CANCELLED';
      order.shipment.status = 'CANCELLED';
      order.updatedAt = stamp;
      recordAudit(
        sanitizeUser(req.currentUser!),
        'CANCEL_ORDER',
        'ORDER',
        order.orderNumber,
        `取消未付款訂單：${reason || '後台取消'}`
      );
      saveDb(db);
      res.json({ order });
      return;
    }

    const refundableRemaining = order.totalTwd - order.refundedAmountTwd;
    if (refundableRemaining <= 0) {
      res.status(400).json({ error: '此訂單已無可退金額。' });
      return;
    }

    const requestedAmount =
      refundType === 'FULL' ? refundableRemaining : Math.round(Number(amountTwd || 0));
    if (requestedAmount <= 0 || requestedAmount > refundableRemaining) {
      res.status(400).json({ error: `退款金額須介於 NT$ 1 至 NT$ ${refundableRemaining}。` });
      return;
    }

    order.refundedAmountTwd += requestedAmount;
    const isNowFull = order.refundedAmountTwd >= order.totalTwd;
    order.paymentStatus = isNowFull ? 'REFUNDED' : 'PARTIALLY_REFUNDED';
    if (isNowFull && order.shipment.status === 'UNFULFILLED') {
      order.shipment.status = 'CANCELLED';
    }

    // Optional stock restoration
    let didRestore = false;
    if (restoreStock && order.stockDeducted && isNowFull) {
      for (const snap of order.items) {
        const prod = db.products.find((p) => p.id === snap.productId);
        if (prod) {
          prod.stock += snap.quantity;
          prod.updatedAt = stamp;
          db.inventoryLedger.unshift({
            id: makeId('inv'),
            productId: prod.id,
            sku: prod.sku,
            productName: prod.name,
            delta: snap.quantity,
            balanceAfter: prod.stock,
            reasonType: 'REFUND_RESTORE',
            referenceId: order.orderNumber,
            operatorEmail: req.currentUser!.email,
            note: '全額退款回補庫存',
            createdAt: stamp,
          });
        }
      }
      order.stockDeducted = false;
      didRestore = true;
    }

    // Linked invoice handling
    const effectiveInvoiceAction = invoiceAction || 'NONE';
    if (effectiveInvoiceAction === 'VOID' && order.invoice.status === 'ISSUED') {
      order.invoice.status = 'VOIDED';
      order.invoice.manualNote = `已執行模擬發票作廢（${stamp}）`;
    } else if (effectiveInvoiceAction === 'ALLOWANCE' && order.invoice.status === 'ISSUED') {
      order.invoice.status = 'ALLOWANCE_ISSUED';
      order.invoice.allowanceAmountTwd = (order.invoice.allowanceAmountTwd || 0) + requestedAmount;
      order.invoice.allowanceNumber = `SIM-ALW-${Math.floor(100000 + Math.random() * 900000)}`;
    } else if (effectiveInvoiceAction === 'MANUAL') {
      order.invoice.status = 'MANUAL_REQUIRED';
      order.invoice.manualNote = `待人工處理發票作廢/折讓：${reason || '退款連動'}`;
    }

    order.refunds.unshift({
      id: makeId('ref'),
      amountTwd: requestedAmount,
      type: isNowFull ? 'FULL' : 'PARTIAL',
      reason: (reason || '後台退款處理').trim(),
      restoredStock: didRestore,
      invoiceAction: effectiveInvoiceAction,
      createdBy: req.currentUser!.email,
      createdAt: stamp,
    });
    order.updatedAt = stamp;

    recordAudit(
      sanitizeUser(req.currentUser!),
      'REFUND_ORDER',
      'ORDER',
      order.orderNumber,
      `退款 NT$ ${requestedAmount}（${isNowFull ? '全額' : '部分'}），發票處置：${effectiveInvoiceAction}`
    );
    saveDb(db);
    res.json({ order });
  });

  // Shipment & Tracking Update
  app.put('/api/admin/orders/:id/shipment', requireAdmin(['STORE_OWNER', 'OPERATIONS', 'CS_STAFF']), (req: AuthedRequest, res) => {
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: '找不到訂單。' });
      return;
    }
    const { status, carrier, trackingNumber } = req.body as {
      status?: Order['shipment']['status'];
      carrier?: string;
      trackingNumber?: string;
    };
    const stamp = nowIso();
    if (status) {
      order.shipment.status = status;
      if (status === 'SHIPPED' && !order.shipment.shippedAt) {
        order.shipment.shippedAt = stamp;
      }
      if (status === 'DELIVERED' && !order.shipment.deliveredAt) {
        order.shipment.deliveredAt = stamp;
      }
    }
    if (typeof carrier === 'string' && carrier.trim()) {
      order.shipment.carrier = carrier.trim();
    }
    if (typeof trackingNumber === 'string') {
      order.shipment.trackingNumber = trackingNumber.trim();
    }
    order.updatedAt = stamp;
    recordAudit(
      sanitizeUser(req.currentUser!),
      'UPDATE_SHIPMENT',
      'ORDER',
      order.orderNumber,
      `出貨狀態：${order.shipment.status}，物流單號：${order.shipment.trackingNumber || '無'}`
    );
    saveDb(db);
    res.json({ order });
  });

  // E-Invoice Retry / Void / Manual Override
  app.post('/api/admin/invoices/:orderId/action', requireAdmin(['STORE_OWNER', 'OPERATIONS', 'CS_STAFF']), (req: AuthedRequest, res) => {
    const order = db.orders.find((o) => o.id === req.params.orderId);
    if (!order) {
      res.status(404).json({ error: '找不到訂單。' });
      return;
    }
    const { action, note } = req.body as {
      action?: 'RETRY_ISSUE' | 'VOID' | 'ALLOWANCE' | 'MARK_MANUAL';
      note?: string;
    };
    const stamp = nowIso();

    if (action === 'RETRY_ISSUE') {
      if (order.paymentStatus !== 'PAID' && order.paymentStatus !== 'PARTIALLY_REFUNDED') {
        res.status(400).json({ error: '僅已付款訂單可重試開立電子發票。' });
        return;
      }
      order.invoice.status = 'ISSUED';
      order.invoice.invoiceNumber = `SIM-${Math.floor(10000000 + Math.random() * 89999999)}`;
      order.invoice.issuedAt = stamp;
      order.invoice.failureReason = undefined;
      order.invoice.manualNote = '後台重試開立成功（模擬介面）';
    } else if (action === 'VOID') {
      order.invoice.status = 'VOIDED';
      order.invoice.manualNote = note || '後台作廢發票（模擬）';
    } else if (action === 'ALLOWANCE') {
      order.invoice.status = 'ALLOWANCE_ISSUED';
      order.invoice.allowanceNumber = `SIM-ALW-${Math.floor(100000 + Math.random() * 900000)}`;
      order.invoice.manualNote = note || '後台開立折讓單（模擬）';
    } else if (action === 'MARK_MANUAL') {
      order.invoice.status = 'MANUAL_REQUIRED';
      order.invoice.manualNote = note || '轉會計人工處理';
    } else {
      res.status(400).json({ error: '無效的發票操作指令。' });
      return;
    }

    order.updatedAt = stamp;
    recordAudit(
      sanitizeUser(req.currentUser!),
      'INVOICE_ACTION',
      'ORDER',
      order.orderNumber,
      `電子發票處置：${action} -> ${order.invoice.status}`
    );
    saveDb(db);
    res.json({ order });
  });

  // CMS & Policies Update
  app.put('/api/admin/cms', requireAdmin(['STORE_OWNER', 'OPERATIONS']), (req: AuthedRequest, res) => {
    const patch = req.body as Partial<CmsContent>;
    db.cms = {
      ...db.cms,
      ...patch,
      updatedAt: nowIso(),
    };
    recordAudit(
      sanitizeUser(req.currentUser!),
      'UPDATE_CMS',
      'CMS',
      'GLOBAL',
      '更新首頁文案、FAQ、客服或政策條款'
    );
    saveDb(db);
    res.json({ cms: db.cms });
  });

  // Shipping Rules Update
  app.put('/api/admin/shipping-rules', requireAdmin(['STORE_OWNER', 'OPERATIONS']), (req: AuthedRequest, res) => {
    const { rules } = req.body as { rules?: ShippingRule[] };
    if (!Array.isArray(rules)) {
      res.status(400).json({ error: '配送規則格式錯誤。' });
      return;
    }
    db.shippingRules = rules.map((r) => ({
      ...r,
      baseFeeTwd: Math.max(0, Math.round(Number(r.baseFeeTwd || 0))),
      freeThresholdTwd:
        r.freeThresholdTwd === null || r.freeThresholdTwd === undefined || String(r.freeThresholdTwd) === ''
          ? null
          : Math.max(0, Math.round(Number(r.freeThresholdTwd))),
      remoteSurchargeTwd: Math.max(0, Math.round(Number(r.remoteSurchargeTwd || 0))),
      enabled: Boolean(r.enabled),
    }));
    recordAudit(
      sanitizeUser(req.currentUser!),
      'UPDATE_SHIPPING_RULES',
      'SHIPPING',
      'MATRIX',
      '更新溫層與區域配送費率規則'
    );
    saveDb(db);
    res.json({ shippingRules: db.shippingRules });
  });

  // RBAC Role Management
  app.put('/api/admin/roles', requireAdmin(['STORE_OWNER']), (req: AuthedRequest, res) => {
    const { userId, role } = req.body as { userId?: string; role?: UserRole };
    const target = db.users.find((u) => u.id === userId);
    if (!target || !role) {
      res.status(404).json({ error: '找不到使用者或角色無效。' });
      return;
    }
    target.role = role;
    recordAudit(
      sanitizeUser(req.currentUser!),
      'UPDATE_ROLE',
      'USER',
      target.id,
      `變更 ${target.email} 權限為 ${role}`
    );
    saveDb(db);
    res.json({ user: sanitizeUser(target) });
  });

  // CSV Exports (UTF-8 with BOM for Taiwan Excel)
  app.get('/api/admin/export/:type', requireAdmin(), (req: AuthedRequest, res) => {
    const exportType = req.params.type;
    let headers: string[] = [];
    let rows: string[][] = [];

    if (exportType === 'orders') {
      headers = [
        '訂單編號',
        '會員Email',
        '溫層',
        '商品小計(TWD)',
        '運費(TWD)',
        '偏遠附加費(TWD)',
        '實付總額(TWD)',
        '已退款金額(TWD)',
        '付款狀態',
        '發票類型',
        '發票狀態',
        '發票號碼',
        '配送狀態',
        '物流商',
        '追蹤編號',
        '建立時間',
      ];
      rows = db.orders.map((o) => [
        o.orderNumber,
        o.memberEmail,
        o.temperature === 'FROZEN' ? '冷凍' : '冷藏',
        String(o.subtotalTwd),
        String(o.shippingFeeTwd),
        String(o.remoteSurchargeTwd),
        String(o.totalTwd),
        String(o.refundedAmountTwd),
        o.paymentStatus,
        o.invoice.type,
        o.invoice.status,
        o.invoice.invoiceNumber || '',
        o.shipment.status,
        o.shipment.carrier,
        o.shipment.trackingNumber,
        o.createdAt,
      ]);
    } else if (exportType === 'inventory') {
      headers = ['時間', 'SKU', '商品名稱', '異動數量', '異動後結餘', '類型', '參考單號', '操作者', '備註'];
      rows = db.inventoryLedger.map((l) => [
        l.createdAt,
        l.sku,
        l.productName,
        String(l.delta),
        String(l.balanceAfter),
        l.reasonType,
        l.referenceId,
        l.operatorEmail,
        l.note,
      ]);
    } else if (exportType === 'members') {
      headers = ['會員ID', '姓名', 'Email', '電話', '角色', '信箱已驗證', '註冊時間'];
      rows = db.users.map((u) => [
        u.id,
        u.name,
        u.email,
        u.phone,
        u.role,
        u.emailVerified ? '是' : '否',
        u.createdAt,
      ]);
    } else {
      res.status(400).json({ error: '不支援的匯出類型。' });
      return;
    }

    const csvBody = [
      headers.map(escapeCsvCell).join(','),
      ...rows.map((r) => r.map(escapeCsvCell).join(',')),
    ].join('\r\n');

    recordAudit(
      sanitizeUser(req.currentUser!),
      'EXPORT_CSV',
      'EXPORT',
      exportType,
      `匯出 ${exportType} CSV 報表`
    );
    saveDb(db);

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="meat-store-${exportType}.csv"`);
    res.send(`\uFEFF${csvBody}`);
  });

  // Reset demo data for testing
  app.post('/api/admin/reset-demo', requireAdmin(['STORE_OWNER']), (_req, res) => {
    db = createInitialDb();
    saveDb(db);
    res.json({ ok: true, message: '已重置為初始 15 項示範商品與範例訂單資料。' });
  });

  // Vite dev middleware OR production static files
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 4310);
  const host = process.env.HOST || '127.0.0.1';
  app.listen(port, host, () => {
    console.log(`Fresh Meat Store: http://${host}:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
