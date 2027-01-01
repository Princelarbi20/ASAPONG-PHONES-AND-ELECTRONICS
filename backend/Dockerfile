FROM node:22-alpine

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=10000

COPY backend/package*.json ./

RUN npm ci --omit=dev && npm cache clean --force

COPY backend/ ./

# Run without root rights; only the upload folders need to be writable.
RUN mkdir -p uploads/products uploads/certificates && chown -R node:node uploads
USER node

EXPOSE 10000

CMD ["npm", "start"]