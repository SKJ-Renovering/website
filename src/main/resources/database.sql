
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
                                   old_request_id BIGINT NOT NULL,
                                   FOREIGN KEY (employee_id) REFERENCES employees(employee_id)
);

INSERT INTO employees
(employee_username, employee_password, employee_first_name, employee_last_name, employee_phone, employee_mail)
VALUES
    ('test', '123', 'Test', 'Employee', '12345678', 'test.employee@example.com'),
    ('alexander', '123', 'Alexander', 'Jensen', '22334455', 'alexander@example.com'),
    ('david', '123', 'David', 'Nielsen', '33445566', 'david@example.com'),
    ('tobias', '123', 'Tobias', 'Hansen', '44556677', 'tobias@example.com');

INSERT INTO requests
(request_body, customer_first_name, customer_last_name, customer_email, customer_phone_number, is_read, is_replied, date_time_received)
VALUES
    ('Hej, jeg vil gerne have et tilbud på en ny terrasse i lærketræ på ca. 30 m².', 'Test', 'Kunde', 'test.kunde@example.com', '12345678', FALSE, FALSE, NOW() - INTERVAL 2 HOUR),

    ('Vi skal have udskiftet seks vinduer og en hoveddør. Hvornår har I tid?', 'Mette', 'Hansen', 'mette.hansen@example.com', '23456789', TRUE, FALSE, NOW() - INTERVAL 1 DAY),

    ('Kan I bygge et skur til haveredskaber? Gerne med listebeklædning.', 'Jonas', 'Nielsen', 'jonas.nielsen@example.com', NULL, FALSE, FALSE, NOW() - INTERVAL 3 DAY),

    ('Vi overvejer at få renoveret vores køkken og vil gerne høre, om I kan stå for hele projektet.', 'Camilla', 'Pedersen', 'camilla.pedersen@example.com', '55667788', TRUE, FALSE, NOW() - INTERVAL 4 DAY),

    ('Hej, vi har en ældre træterrasse, som trænger til en større renovering. Kan I komme ud og give et tilbud?', 'Martin', 'Larsen', 'martin.larsen@example.com', '66778899', FALSE, FALSE, NOW() - INTERVAL 5 DAY),

    ('Jeg vil gerne have lagt nyt trægulv i vores stue på cirka 35 m². Hvad vil det koste?', 'Louise', 'Andersen', 'louise.andersen@example.com', '77889900', TRUE, FALSE, NOW() - INTERVAL 6 DAY),

    ('Vi har problemer med vores hoveddør, som ikke lukker ordentligt. Kan I hjælpe med en reparation?', 'Peter', 'Christensen', 'peter.christensen@example.com', NULL, FALSE, FALSE, NOW() - INTERVAL 7 DAY),

    ('Kan I hjælpe med at bygge en carport med plads til to biler? Vi har allerede tegninger klar.', 'Sofie', 'Madsen', 'sofie.madsen@example.com', '88990011', TRUE, FALSE, NOW() - INTERVAL 8 DAY),

    ('Vi ønsker at få udskiftet taget på vores sommerhus. Det er cirka 120 m².', 'Henrik', 'Olsen', 'henrik.olsen@example.com', '99001122', TRUE, FALSE, NOW() - INTERVAL 9 DAY),

    ('Hej, laver I også mindre opgaver? Vi har blandt andet en trappe, der skal repareres.', 'Anna', 'Jørgensen', 'anna.jorgensen@example.com', NULL, FALSE, FALSE, NOW() - INTERVAL 10 DAY),

    ('Vi vil gerne have monteret nye indvendige døre i hele huset. Der er tale om syv døre.', 'Thomas', 'Petersen', 'thomas.petersen@example.com', '11223344', TRUE, FALSE, NOW() - INTERVAL 12 DAY),

    ('Kan I hjælpe med at efterisolere vores loft og montere ny loftbeklædning?', 'Maria', 'Christiansen', 'maria.christiansen@example.com', '22334466', TRUE, FALSE, NOW() - INTERVAL 13 DAY),

    ('Vi skal have bygget en træterrasse på cirka 45 m² med en lille trappe ned til haven.', 'Anders', 'Thomsen', 'anders.thomsen@example.com', '33445577', FALSE, FALSE, NOW() - INTERVAL 15 DAY),

    ('Hej, vi ønsker et tilbud på udskiftning af vinduer i vores hus. Der er cirka 12 vinduer.', 'Katrine', 'Møller', 'katrine.moller@example.com', NULL, TRUE, FALSE, NOW() - INTERVAL 16 DAY),

    ('Vi har købt et ældre hus og ønsker hjælp til en større indvendig renovering. Kan I stå for totalentreprisen?', 'Michael', 'Christensen', 'michael.christensen@example.com', '44556688', TRUE, FALSE, NOW() - INTERVAL 18 DAY);

INSERT INTO archived_requests
(request_body, customer_first_name, customer_last_name, customer_email, customer_phone_number, date_time_received, date_time_replied, employee_id, old_request_id)
VALUES
    ('Hej, kan I lægge nyt trægulv i vores stue og køkken?', 'Arkiv', 'Kunde', 'arkiv.kunde@example.com', '87654321', NOW() - INTERVAL 10 DAY, NOW() - INTERVAL 9 DAY, 1, 1001),

    ('Vi vil gerne have bygget en carport til to biler.', 'Sofie', 'Larsen', 'sofie.larsen@example.com', '34567890', NOW() - INTERVAL 14 DAY, NOW() - INTERVAL 12 DAY, 1, 1002),

    ('Laver I også mindre reparationer, f.eks. en knækket trappe?', 'Peter', 'Andersen', 'peter.andersen@example.com', NULL, NOW() - INTERVAL 20 DAY, NOW() - INTERVAL 19 DAY, 1, 1003),

    ('Vi ønsker at få udskiftet alle vinduer i vores hus. Kan I give et samlet tilbud?', 'Niels', 'Jensen', 'niels.jensen@example.com', '55667799', NOW() - INTERVAL 25 DAY, NOW() - INTERVAL 24 DAY, 2, 1004),

    ('Kan I bygge en overdækket terrasse med tilhørende rækværk?', 'Julie', 'Poulsen', 'julie.poulsen@example.com', '66778811', NOW() - INTERVAL 30 DAY, NOW() - INTERVAL 28 DAY, 2, 1005),

    ('Vi skal have renoveret vores badeværelse og har brug for hjælp til tømrerarbejdet.', 'Rasmus', 'Mortensen', 'rasmus.mortensen@example.com', NULL, NOW() - INTERVAL 35 DAY, NOW() - INTERVAL 34 DAY, 3, 1006),

    ('Hej, vi vil gerne have monteret nye gulvlister og gerigter i hele huset.', 'Emma', 'Knudsen', 'emma.knudsen@example.com', '77889911', NOW() - INTERVAL 40 DAY, NOW() - INTERVAL 38 DAY, 3, 1007),

    ('Vi har brug for hjælp til at reparere en vandskadet trævæg i vores sommerhus.', 'Frederik', 'Holm', 'frederik.holm@example.com', '88990022', NOW() - INTERVAL 45 DAY, NOW() - INTERVAL 44 DAY, 4, 1008),

    ('Kan I hjælpe med at bygge et nyt redskabsskur med fladt tag?', 'Camilla', 'Berg', 'camilla.berg@example.com', NULL, NOW() - INTERVAL 50 DAY, NOW() - INTERVAL 48 DAY, 4, 1009);
