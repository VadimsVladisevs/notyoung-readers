# One image: Spring Boot serves the API and the built React app. Covers come from MongoDB (GridFS).
# Tests don't run here (Testcontainers needs Docker); run ./mvnw verify and npm test before pushing.

# 1. Frontend
FROM node:24-slim AS frontend
WORKDIR /build/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# 2. Backend jar with the frontend in static/
FROM eclipse-temurin:25-jdk AS backend
WORKDIR /build/backend
COPY backend/mvnw backend/pom.xml ./
COPY backend/.mvn/ .mvn/
RUN ./mvnw -B -q dependency:go-offline
COPY backend/src/ src/
COPY --from=frontend /build/frontend/dist/ src/main/resources/static/
RUN ./mvnw -B -q -DskipTests package && cp target/readers-club-*.jar /build/app.jar
# The AOT cache below only works with an unpacked jar
RUN java -Djarmode=tools -jar /build/app.jar extract --destination /build/app

# 3. Runtime
FROM eclipse-temurin:25-jre
RUN useradd --system --no-create-home app
WORKDIR /app
COPY --from=backend /build/app/ ./
# Training run for a faster start: Spring starts and exits before serving, the JVM saves the loaded classes to app.aot.
# It never uses the database, so DB_URL is a dummy. Use the same JVM and GC as the ENTRYPOINT, or the cache is ignored.
RUN DB_URL=mongodb://localhost:27017 java -XX:AOTCacheOutput=app.aot -XX:+UseSerialGC -Dspring.context.exit=onRefresh -jar app.jar \
    && test -s app.aot
USER app
# Render Free: 512 MB for the whole container. PORT comes from Render.
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=70", "-XX:+UseSerialGC", "-Xss512k", "-XX:+ExitOnOutOfMemoryError", "-XX:AOTCache=app.aot", "-jar", "app.jar"]
