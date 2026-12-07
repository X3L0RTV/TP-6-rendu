CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(60) NOT NULL
);

ALTER TABLE tasks
    ADD COLUMN user_id INT,
    ADD CONSTRAINT fk_tasks_user FOREIGN KEY (user_id) REFERENCES users(id);
