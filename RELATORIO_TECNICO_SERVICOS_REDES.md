# Relatório Técnico de Serviços de Rede

## 1. Objetivo

Este relatório descreve a configuração do servidor web e a estrutura dos serviços de arquivos do projeto `imersalab`, avaliando o atendimento aos requisitos técnicos de rede definidos para ambiente Docker Compose.

## 2. Arquitetura do ambiente Docker Compose

O projeto utiliza `docker-compose` para orquestrar os serviços. A configuração está presente em `docker-compose.yml` e envolve os seguintes containers:

- `nginx`: servidor web e proxy reverso
- `php-app`: interpretador PHP com Apache
- `mysql-db`: banco de dados MySQL
- `ftp-server`: serviço FTP para upload de arquivos

Todos os containers estão conectados à rede Docker `imersalab_network` com driver `bridge`.

## 3. Servidor web e proxy reverso

### 3.1 Nginx

O serviço `nginx` usa a imagem `nginx:alpine` e expõe a porta `80` para acesso externo.

Configuração principal em `docker/nginx/default.conf`:

- `listen 80`
- `server_name localhost`
- `root /var/www/html`
- `index index.html index.php`
- `client_max_body_size 10M`

Rotas configuradas:

- `/admin/` encaminha para `http://php-app:80`
- `/api/` encaminha para `http://php-app:80`
- recursos estáticos (`index.html`, `viewer.html`, `css/`, `js/`, `data/`, `manifest.json`) são servidos diretamente pelo Nginx
- outras requisições usam `try_files $uri $uri/ @php` e, quando necessário, são redirecionadas para o backend PHP

Essa configuração posiciona o Nginx como proxy reverso na frente do backend PHP, gerenciando requisições estáticas e dinâmicas.

### 3.2 Apache / PHP

O container `php-app` é construído a partir de `docker/php/Dockerfile` e utiliza `php:8.2-apache`.

Principais características:

- instala extensões PHP necessárias: `pdo`, `pdo_mysql`, `mbstring`, `zip`
- instala `git` e `composer`
- habilita `mod_rewrite`
- redefine o `DocumentRoot` para `/var/www/html/public`
- define permissões de diretório em `apache2.conf`

Dessa forma, o Apache serve como servidor de aplicação PHP, enquanto o Nginx atua na camada de proxy reverso.

## 4. Banco de dados

O serviço `mysql-db` usa a imagem `mysql:8.0` e expõe internamente a porta `3306`.

Configuração de ambiente:

- `MYSQL_ROOT_PASSWORD` com valor de `${DB_ROOT_PASSWORD}`
- `MYSQL_DATABASE` com valor de `${DB_NAME}`
- `MYSQL_USER` com valor de `${DB_USER}`
- `MYSQL_PASSWORD` com valor de `${DB_PASSWORD}`

Persistência de dados:

- volume `db_data` montado em `/var/lib/mysql`

Inicialização do banco:

- `./database/schema.sql` como script de criação de esquema
- `./database/seed.sql` como script de dados iniciais

## 5. Serviço de arquivos e persistência

### 5.1 FTP

O projeto inclui um serviço FTP configurado no `docker-compose.yml`:

- `ftp-server`
- imagem: `stilliard/pure-ftpd`
- portas expostas:
  - `21:21`
  - `30000-30009:30000-30009` (passive FTP)
- volume persistente `uploads_vol:/home/ftpuser/uploads`
- variáveis de ambiente:
  - `PUBLICHOST: localhost`
  - `FTP_USER_NAME: ${FTP_USER}`
  - `FTP_USER_PASS: ${FTP_PASS}`
  - `FTP_USER_HOME: /home/ftpuser`

Esse container fornece acesso FTP para upload de arquivos e mantém os dados em um volume Docker persistente.

### 5.2 NFS / armazenamento compartilhado

Não há configuração de NFS real no repositório atualmente.

O armazenamento de arquivos de upload é tratado por um volume Docker chamado `uploads_vol`, que provê persistência fora do container.