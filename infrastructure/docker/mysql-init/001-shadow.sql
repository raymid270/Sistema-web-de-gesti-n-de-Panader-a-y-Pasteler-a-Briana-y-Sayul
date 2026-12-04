CREATE DATABASE IF NOT EXISTS pangest_cms_shadow CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
GRANT ALL PRIVILEGES ON pangest_cms_shadow.* TO 'pangest_cms_app'@'%';
