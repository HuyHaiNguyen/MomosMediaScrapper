FROM node:20-alpine AS builder
WORKDIR /usr/src/app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

FROM nginx:stable-alpine
# Copy built assets from builder
COPY --from=builder /usr/src/app/dist /usr/share/nginx/html
# Expose port (default is 80)
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
