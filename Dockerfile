FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev
COPY server.js multi.js index.html geo-zagreb-centar.js imagery-zagreb-centar.js imagery-zagreb-centar.jpg ./
ENV PORT=10000
EXPOSE 10000
CMD ["node","server.js"]
