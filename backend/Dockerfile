FROM maven:3.10.2-eclipse-temurin-27 AS montar
WORKDIR /app
COPY pom.xml .
# O Maven Central às vezes recusa por excesso de pedidos (429).
RUN for wait in 15 45 90 0; do mvn -q -B dependency:go-offline && exit 0; sleep $wait; done; exit 1
COPY src src
# Os testes rodam no GitHub Actions, com Redis e PostgreSQL de verdade.
RUN mvn -q -B package -DskipTests && java -Djarmode=tools -jar target/radar.jar extract --layers --launcher --destination camadas

FROM eclipse-temurin:25-jre
# Motor LaTeX do PDF do currículo: pacotes fixos na imagem, nenhuma rede em
# tempo de uso e nenhum serviço externo recebendo o currículo.
RUN apt-get update \
 && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
      texlive-latex-base texlive-latex-recommended lmodern \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=montar /app/camadas/dependencies/ ./
COPY --from=montar /app/camadas/spring-boot-loader/ ./
COPY --from=montar /app/camadas/snapshot-dependencies/ ./
COPY --from=montar /app/camadas/application/ ./
RUN useradd --system --no-create-home radar
USER radar
# Na Vercel, a variável PORT do projeto precisa ser 8080: sem root, a porta 80 não é garantida.
ENV PORT=8080
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=70 -XX:TieredStopAtLevel=1 -XX:+UseSerialGC -Djava.io.tmpdir=/tmp"
EXPOSE 8080
CMD ["java", "org.springframework.boot.loader.launch.JarLauncher"]
