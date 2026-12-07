# syntax=docker/dockerfile:1

FROM node:22-alpine AS dev
WORKDIR /app
COPY package*.json ./
RUN npm ci
EXPOSE 4200

CMD ["sh", "-c", "CFG=development; if [ -n \"$PUSHER_KEY$PUSHER_CLUSTER$BEAMS_INSTANCE_ID$RECAPTCHA_SITE_KEY\" ]; then F=src/environments/environment.docker.ts; cp src/environments/environment.ts $F; [ -n \"$PUSHER_KEY\" ] && sed -i \"s|key: '[^']*'|key: '$PUSHER_KEY'|\" $F; [ -n \"$PUSHER_CLUSTER\" ] && sed -i \"s|cluster: '[^']*'|cluster: '$PUSHER_CLUSTER'|\" $F; [ -n \"$BEAMS_INSTANCE_ID\" ] && sed -i \"s|instanceId: '[^']*'|instanceId: '$BEAMS_INSTANCE_ID'|\" $F; [ -n \"$RECAPTCHA_SITE_KEY\" ] && sed -i \"s|recaptchaSiteKey: '[^']*'|recaptchaSiteKey: '$RECAPTCHA_SITE_KEY'|\" $F; CFG=docker; fi; exec npx ng serve -c $CFG --host 0.0.0.0 --poll 2000"]

FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
ARG API_URL
ARG RECAPTCHA_SITE_KEY
ARG PUSHER_KEY
ARG PUSHER_CLUSTER
ARG BEAMS_INSTANCE_ID
RUN F=src/environments/environment.prod.ts; \
    if [ -n "$PUSHER_KEY" ]; then sed -i "s|key: '[^']*'|key: '${PUSHER_KEY}'|" $F; fi; \
    if [ -n "$PUSHER_CLUSTER" ]; then sed -i "s|cluster: '[^']*'|cluster: '${PUSHER_CLUSTER}'|" $F; fi; \
    if [ -n "$BEAMS_INSTANCE_ID" ]; then sed -i "s|instanceId: '[^']*'|instanceId: '${BEAMS_INSTANCE_ID}'|" $F; fi
RUN if [ -n "$API_URL" ]; then \
      sed -i "s|apiUrlBase: \".*\"|apiUrlBase: \"${API_URL}\"|" src/environments/environment.prod.ts; \
    fi; \
    if [ -n "$RECAPTCHA_SITE_KEY" ]; then \
      sed -i "s|recaptchaSiteKey: '.*'|recaptchaSiteKey: '${RECAPTCHA_SITE_KEY}'|" src/environments/environment.prod.ts; \
    fi
RUN npx ng build --configuration production

FROM nginx:alpine AS prod
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/www /usr/share/nginx/html
EXPOSE 80