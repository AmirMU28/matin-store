# ==========================================
# Stage 1: نصب پکیج‌ها (Dependencies)
# ==========================================
FROM node:22-alpine AS deps
RUN apk add --no-cache libc6-compat openssl
WORKDIR /app

# کپی کردن فایل‌های نیازمندی
COPY package.json package-lock.json ./

# 🔥 جادوی ضد تحریم: تنظیم میرور NPM برای دانلود بدون قطعی
RUN npm config set registry https://registry.npmmirror.com/

# 🔥 به جای ci از install استفاده می‌کنیم و پکیج‌های جا مانده را به زور نصب می‌کنیم
RUN npm install 
#--registry=https://npm.liara.ir
RUN npm install dotenv prisma

# ==========================================
# Stage 2: بیلد کردن پروژه (Builder)
# ==========================================
FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# ساخت کلاینت پریزما (الان دیگر ارور نمی‌دهد چون پریزما و dotenv نصب شده‌اند)
RUN npx prisma generate

# بیلد کردن پروژه نکست
RUN npm run build

# ==========================================
# Stage 3: ایمیج نهایی و سبک (Runner)
# ==========================================
FROM node:22-alpine AS runner
WORKDIR /app

# تنظیم متغیر محیطی برای پروداکشن
ENV NODE_ENV production
ENV NEXT_TELEMETRY_DISABLED 1

# ایجاد کاربر غیر دسترسی روت برای امنیت بیشتر
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# 🔥 ساخت پوشه public/uploads از قبل با دسترسی کامل به یوزر nextjs
RUN mkdir -p public/uploads && chown -R nextjs:nodejs public

COPY --from=builder /app/public ./public
# 🔥 این خط جادویی را اضافه کردیم تا شمای دیتابیس هم به سرور منتقل شود
COPY --from=builder /app/prisma ./prisma
# کپی کردن پوشه استندالون که نکست ساخته است
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/scripts/payment-maintenance.mjs ./scripts/payment-maintenance.mjs
RUN mkdir -p .next/cache/images && chown nextjs:nodejs .next/cache .next/cache/images

USER nextjs

EXPOSE 3000
ENV PORT 3000
ENV HOSTNAME "0.0.0.0"

# اجرای مستقیم فایل سرور بدون نیاز به npm
CMD ["node", "server.js"]
