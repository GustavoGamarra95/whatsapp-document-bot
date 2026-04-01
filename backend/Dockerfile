FROM node:20-alpine

RUN apk add --no-cache poppler-utils

WORKDIR /app

COPY package.json .
RUN npm install

COPY . .

CMD ["node", "server.js"]
