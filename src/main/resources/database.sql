
CREATE DATABASE IF NOT EXISTS toemrerfirma
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_danish_ci;

USE toemrerfirma;

DROP TABLE IF EXISTS archived_requests;
DROP TABLE IF EXISTS requests;
DROP TABLE IF EXISTS employees;

CREATE TABLE employees (
                           employee_id BIGINT AUTO_INCREMENT PRIMARY KEY,
                           employee_username VARCHAR(255) NOT NULL UNIQUE,
                           employee_password VARCHAR(255) NOT NULL,
                           employee_first_name VARCHAR(255) NOT NULL,
                           employee_last_name VARCHAR(255) NOT NULL,
                           employee_phone VARCHAR(255) NOT NULL,
                           employee_mail VARCHAR(255) NOT NULL UNIQUE
);

CREATE TABLE requests (
                          request_id BIGINT AUTO_INCREMENT PRIMARY KEY,
                          request_body TEXT NOT NULL,
                          customer_first_name VARCHAR(255) NOT NULL,
                          customer_last_name VARCHAR(255) NOT NULL,
                          customer_email VARCHAR(255) NOT NULL,
                          customer_phone_number VARCHAR(255),
                          is_read BOOLEAN NOT NULL DEFAULT FALSE,
                          is_replied BOOLEAN NOT NULL DEFAULT FALSE,
                          date_time_received DATETIME NOT NULL
);

CREATE TABLE archived_requests (
                                   request_id BIGINT AUTO_INCREMENT PRIMARY KEY,
                                   request_body TEXT NOT NULL,
                                   customer_first_name VARCHAR(255) NOT NULL,
                                   customer_last_name VARCHAR(255) NOT NULL,
                                   customer_email VARCHAR(255) NOT NULL,
                                   customer_phone_number VARCHAR(255),
                                   date_time_received DATETIME,
                                   date_time_replied DATETIME,
                                   employee_id BIGINT,
                                   FOREIGN KEY (employee_id) REFERENCES employees(employee_id)
);

INSERT INTO employees
(employee_username, employee_password, employee_first_name, employee_last_name, employee_phone, employee_mail)
VALUES
    ('test', '123', 'Test', 'Employee', '12345678', 'test.employee@example.com');

INSERT INTO requests
(request_body, customer_first_name, customer_last_name, customer_email, customer_phone_number, is_read, is_replied, date_time_received)
VALUES
    ('Hej, jeg vil gerne have et tilbud på en ny terrasse i lærketræ på ca. 30 m².', 'Test', 'Kunde', 'test.kunde@example.com', '12345678', FALSE, FALSE, NOW() - INTERVAL 2 HOUR),
    ('Vi skal have udskiftet seks vinduer og en hoveddør. Hvornår har I tid?', 'Mette', 'Hansen', 'mette.hansen@example.com', '23456789', TRUE, FALSE, NOW() - INTERVAL 1 DAY),
    ('Kan I bygge et skur til haveredskaber? Gerne med listebeklædning.', 'Jonas', 'Nielsen', 'jonas.nielsen@example.com', NULL, FALSE, FALSE, NOW() - INTERVAL 3 DAY);

INSERT INTO archived_requests
(request_body, customer_first_name, customer_last_name, customer_email, customer_phone_number, date_time_received, date_time_replied, employee_id)
VALUES
    ('Hej, kan I lægge nyt trægulv i vores stue og køkken?', 'Arkiv', 'Kunde', 'arkiv.kunde@example.com', '87654321', NOW() - INTERVAL 10 DAY, NOW() - INTERVAL 9 DAY, 1),
    ('Vi vil gerne have bygget en carport til to biler.', 'Sofie', 'Larsen', 'sofie.larsen@example.com', '34567890', NOW() - INTERVAL 14 DAY, NOW() - INTERVAL 12 DAY, 1),
    ('Laver I også mindre reparationer, f.eks. en knækket trappe?', 'Peter', 'Andersen', 'peter.andersen@example.com', NULL, NOW() - INTERVAL 20 DAY, NOW() - INTERVAL 19 DAY, 1);
