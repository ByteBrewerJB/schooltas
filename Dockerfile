# School – schoolapps voor een kind: startscherm op /, elke app onder /<id>/ (Stripmaker, Raadsels)
# Geen npm-pakketten nodig: alleen Node.js.
FROM node:22-alpine

ENV NODE_ENV=production \
    PORT=8800 \
    TZ=Europe/Amsterdam

WORKDIR /app
COPY server.js ./
COPY lib ./lib
COPY start ./start
COPY apps ./apps
COPY locales ./locales

# data/ is een volume met een map per app (data/strip/: strips, plaatjes, prullenbak, mail.json; data/raadsels/: voortgang)
RUN mkdir -p /app/data && chown -R node:node /app/data
USER node
VOLUME ["/app/data"]
EXPOSE 8800

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||8800)+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.js"]
