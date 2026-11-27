FROM node:22-alpine

WORKDIR /app

COPY package.json ./
RUN npm install --omit=dev

COPY db ./db
COPY src ./src

EXPOSE 5000

CMD ["node", "src/server.js"]
