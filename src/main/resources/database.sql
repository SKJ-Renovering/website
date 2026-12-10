
CREATE DATABASE IF NOT EXISTS toemrerfirma
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_danish_ci;

USE toemrerfirma;

DROP TABLE IF EXISTS archived_requests;
DROP TABLE IF EXISTS requests;
DROP TABLE IF EXISTS employees;

-- Model: Employee
CREATE TABLE employees (
                           employee_id BIGINT AUTO_INCREMENT PRIMARY KEY,
                           employee_username VARCHAR(255) NOT NULL UNIQUE,
                           employee_password VARCHAR(255) NOT NULL,
                           employee_first_name VARCHAR(255) NOT NULL,
                           employee_last_name VARCHAR(255) NOT NULL,
                           employee_phone VARCHAR(255) NOT NULL,
                           employee_mail VARCHAR(255) NOT NULL UNIQUE,
                           -- Sættes ved login. NULL = har aldrig logget ind (får ingen påmindelsesmail)
                           last_login_at DATETIME,
                           -- Sættes når påmindelsesmailen er sendt, nulstilles ved næste login
                           last_reminder_sent_at DATETIME
);

-- Model: Request
CREATE TABLE requests (
                          request_id BIGINT AUTO_INCREMENT PRIMARY KEY,
                          request_body TEXT NOT NULL,
                          customer_first_name VARCHAR(255) NOT NULL,
                          customer_last_name VARCHAR(255) NOT NULL,
                          customer_email VARCHAR(255) NOT NULL,
                          customer_phone_number VARCHAR(255),
                          is_read BOOLEAN NOT NULL DEFAULT FALSE,
                          last_read_by_employee_id BIGINT,
                          date_time_first_read DATETIME,
                          is_replied BOOLEAN NOT NULL DEFAULT FALSE,
                          date_time_received DATETIME NOT NULL,
                          -- Intern note til medarbejderne. NULL = ingen note.
                          note TEXT,
                          FOREIGN KEY (last_read_by_employee_id) REFERENCES employees(employee_id)
);

-- Model: ArchivedRequest
CREATE TABLE archived_requests (
                                   request_id BIGINT AUTO_INCREMENT PRIMARY KEY,
                                   request_body TEXT NOT NULL,
                                   customer_first_name VARCHAR(255) NOT NULL,
                                   customer_last_name VARCHAR(255) NOT NULL,
                                   customer_email VARCHAR(255) NOT NULL,
                                   old_request_id BIGINT NOT NULL,
                                   customer_phone_number VARCHAR(255),
                                   date_time_received DATETIME,
                                   date_time_first_read DATETIME,
                                   date_time_replied DATETIME,
                                   employee_id BIGINT,
                                   reply_subject VARCHAR(255),
                                   reply_body TEXT,
                                   -- Noten fra forespørgslen, som den var da den blev arkiveret
                                   note TEXT,
                                   FOREIGN KEY (employee_id) REFERENCES employees(employee_id)
);

-- ---------------------------------------------------------------------------
-- Testdata
-- ---------------------------------------------------------------------------

-- Medarbejdere får id 1-4 i denne rækkefølge
INSERT INTO employees
(employee_username, employee_password, employee_first_name, employee_last_name, employee_phone, employee_mail)
VALUES
    ('test', '{bcrypt}$2a$10$LgOJY7Wb7.JVx6kOoWeEguSwjH7mERVmlq4oniFrrBRyTmtTSTP6m', 'Test', 'Employee', '12345678', 'test.employee@example.com'),
    ('alexander', '{bcrypt}$2a$10$LgOJY7Wb7.JVx6kOoWeEguSwjH7mERVmlq4oniFrrBRyTmtTSTP6m', 'Alexander', 'Jensen', '22334455', 'alexander@example.com'),
    ('david', '{bcrypt}$2a$10$LgOJY7Wb7.JVx6kOoWeEguSwjH7mERVmlq4oniFrrBRyTmtTSTP6m', 'David', 'Nielsen', '33445566', 'david@example.com'),
    ('tobias', '{bcrypt}$2a$10$LgOJY7Wb7.JVx6kOoWeEguSwjH7mERVmlq4oniFrrBRyTmtTSTP6m', 'Tobias', 'Hansen', '44556677', 'tobias@example.com');

-- Aktive forespørgsler (ikke besvaret endnu).
-- Ulæste: is_read FALSE, last_read_by_employee_id og date_time_first_read er NULL.
-- Læste: is_read TRUE, last_read_by_employee_id er sat, og date_time_first_read ligger efter date_time_received.
-- Mette Hansen er læst, markeret som ulæst og læst igen: first_read er tidspunktet for den seneste læsning,
-- fordi "Markér som ulæst" nulstiller det.
-- Jonas Nielsen er læst én gang og markeret som ulæst igen: first_read og last_read_by er begge NULL.
INSERT INTO requests
(request_body, customer_first_name, customer_last_name, customer_email, customer_phone_number,
 is_read, last_read_by_employee_id, date_time_first_read, is_replied, date_time_received)
VALUES
    ('Hej, jeg vil gerne have et tilbud på en ny terrasse i lærketræ på ca. 30 m².', 'Test', 'Kunde', 'test.kunde@example.com', '12345678',
     FALSE, NULL, NULL, FALSE, NOW() - INTERVAL 2 HOUR),

    ('Vi skal have udskiftet seks vinduer og en hoveddør. Hvornår har I tid?', 'Mette', 'Hansen', 'mette.hansen@example.com', '23456789',
     TRUE, 2, NOW() - INTERVAL 1 DAY + INTERVAL 1 HOUR, FALSE, NOW() - INTERVAL 1 DAY),

    ('Kan I bygge et skur til haveredskaber? Gerne med listebeklædning.', 'Jonas', 'Nielsen', 'jonas.nielsen@example.com', '34567812',
     FALSE, NULL, NULL, FALSE, NOW() - INTERVAL 3 DAY),

    ('Vi overvejer at få renoveret vores køkken og vil gerne høre, om I kan stå for hele projektet.', 'Camilla', 'Pedersen', 'camilla.pedersen@example.com', '55667788',
     TRUE, 2, NOW() - INTERVAL 4 DAY + INTERVAL 2 HOUR, FALSE, NOW() - INTERVAL 4 DAY),

    ('Hej, vi har en ældre træterrasse, som trænger til en større renovering. Kan I komme ud og give et tilbud?', 'Martin', 'Larsen', 'martin.larsen@example.com', '66778899',
     FALSE, NULL, NULL, FALSE, NOW() - INTERVAL 5 DAY),

    ('Jeg vil gerne have lagt nyt trægulv i vores stue på cirka 35 m². Hvad vil det koste?', 'Louise', 'Andersen', 'louise.andersen@example.com', '77889900',
     TRUE, 3, NOW() - INTERVAL 6 DAY + INTERVAL 30 MINUTE, FALSE, NOW() - INTERVAL 6 DAY),

    ('Vi har problemer med vores hoveddør, som ikke lukker ordentligt. Kan I hjælpe med en reparation?', 'Peter', 'Christensen', 'peter.christensen@example.com', NULL,
     FALSE, NULL, NULL, FALSE, NOW() - INTERVAL 7 DAY),

    ('Kan I hjælpe med at bygge en carport med plads til to biler? Vi har allerede tegninger klar.', 'Sofie', 'Madsen', 'sofie.madsen@example.com', '88990011',
     TRUE, 4, NOW() - INTERVAL 8 DAY + INTERVAL 3 HOUR, FALSE, NOW() - INTERVAL 8 DAY),

    ('Vi ønsker at få udskiftet taget på vores sommerhus. Det er cirka 120 m².', 'Henrik', 'Olsen', 'henrik.olsen@example.com', '99001122',
     TRUE, 1, NOW() - INTERVAL 9 DAY + INTERVAL 1 HOUR, FALSE, NOW() - INTERVAL 9 DAY),

    ('Hej, laver I også mindre opgaver? Vi har blandt andet en trappe, der skal repareres.', 'Anna', 'Jørgensen', 'anna.jorgensen@example.com', '45678123',
     FALSE, NULL, NULL, FALSE, NOW() - INTERVAL 10 DAY),

    ('Vi vil gerne have monteret nye indvendige døre i hele huset. Der er tale om syv døre.', 'Thomas', 'Petersen', 'thomas.petersen@example.com', '11223344',
     TRUE, 2, NOW() - INTERVAL 12 DAY + INTERVAL 5 HOUR, FALSE, NOW() - INTERVAL 12 DAY),

    ('Kan I hjælpe med at efterisolere vores loft og montere ny loftbeklædning?', 'Maria', 'Christiansen', 'maria.christiansen@example.com', '22334466',
     TRUE, 3, NOW() - INTERVAL 13 DAY + INTERVAL 2 HOUR, FALSE, NOW() - INTERVAL 13 DAY),

    ('Vi skal have bygget en træterrasse på cirka 45 m² med en lille trappe ned til haven.', 'Anders', 'Thomsen', 'anders.thomsen@example.com', '33445577',
     FALSE, NULL, NULL, FALSE, NOW() - INTERVAL 15 DAY),

    ('Hej, vi ønsker et tilbud på udskiftning af vinduer i vores hus. Der er cirka 12 vinduer.', 'Katrine', 'Møller', 'katrine.moller@example.com', NULL,
     TRUE, 4, NOW() - INTERVAL 16 DAY + INTERVAL 1 HOUR, FALSE, NOW() - INTERVAL 16 DAY),

    ('Vi har købt et ældre hus og ønsker hjælp til en større indvendig renovering. Kan I stå for totalentreprisen?', 'Michael', 'Christensen', 'michael.christensen@example.com', '44556688',
     TRUE, 1, NOW() - INTERVAL 18 DAY + INTERVAL 6 HOUR, FALSE, NOW() - INTERVAL 18 DAY);

-- Arkiverede forespørgsler (besvaret).
-- Rækkefølgen i tid er altid: date_time_received < date_time_first_read < date_time_replied.
-- employee_id er den medarbejder der svarede. old_request_id er id'et forespørgslen havde i requests.
-- 20 rækker, så arkivet har to sider med 15 per side.
INSERT INTO archived_requests
(request_body, customer_first_name, customer_last_name, customer_email, old_request_id, customer_phone_number,
 date_time_received, date_time_first_read, date_time_replied, employee_id)
VALUES
    ('Hej, kan I lægge nyt trægulv i vores stue og køkken?', 'Arkiv', 'Kunde', 'arkiv.kunde@example.com', 1001, '87654321',
     NOW() - INTERVAL 10 DAY, NOW() - INTERVAL 10 DAY + INTERVAL 2 HOUR, NOW() - INTERVAL 9 DAY, 1),

    ('Vi vil gerne have bygget en carport til to biler.', 'Sofie', 'Larsen', 'sofie.larsen@example.com', 1002, '34567890',
     NOW() - INTERVAL 14 DAY, NOW() - INTERVAL 14 DAY + INTERVAL 5 HOUR, NOW() - INTERVAL 12 DAY, 1),

    ('Laver I også mindre reparationer, f.eks. en knækket trappe?', 'Peter', 'Andersen', 'peter.andersen@example.com', 1003, '41239876',
     NOW() - INTERVAL 20 DAY, NOW() - INTERVAL 20 DAY + INTERVAL 1 HOUR, NOW() - INTERVAL 19 DAY, 1),

    ('Vi ønsker at få udskiftet alle vinduer i vores hus. Kan I give et samlet tilbud?', 'Niels', 'Jensen', 'niels.jensen@example.com', 1004, '55667799',
     NOW() - INTERVAL 25 DAY, NOW() - INTERVAL 25 DAY + INTERVAL 3 HOUR, NOW() - INTERVAL 24 DAY, 2),

    ('Kan I bygge en overdækket terrasse med tilhørende rækværk?', 'Julie', 'Poulsen', 'julie.poulsen@example.com', 1005, '66778811',
     NOW() - INTERVAL 30 DAY, NOW() - INTERVAL 29 DAY, NOW() - INTERVAL 28 DAY, 2),

    ('Vi skal have renoveret vores badeværelse og har brug for hjælp til tømrerarbejdet.', 'Rasmus', 'Mortensen', 'rasmus.mortensen@example.com', 1006, '24681357',
     NOW() - INTERVAL 35 DAY, NOW() - INTERVAL 35 DAY + INTERVAL 4 HOUR, NOW() - INTERVAL 34 DAY, 3),

    ('Hej, vi vil gerne have monteret nye gulvlister og gerigter i hele huset.', 'Emma', 'Knudsen', 'emma.knudsen@example.com', 1007, '77889911',
     NOW() - INTERVAL 40 DAY, NOW() - INTERVAL 39 DAY, NOW() - INTERVAL 38 DAY, 3),

    ('Vi har brug for hjælp til at reparere en vandskadet trævæg i vores sommerhus.', 'Frederik', 'Holm', 'frederik.holm@example.com', 1008, '88990022',
     NOW() - INTERVAL 45 DAY, NOW() - INTERVAL 45 DAY + INTERVAL 1 HOUR, NOW() - INTERVAL 44 DAY, 4),

    ('Kan I hjælpe med at bygge et nyt redskabsskur med fladt tag?', 'Camilla', 'Berg', 'camilla.berg@example.com', 1009, '23344556',
     NOW() - INTERVAL 50 DAY, NOW() - INTERVAL 49 DAY, NOW() - INTERVAL 48 DAY, 4),

    ('Vi vil gerne have udskiftet tre vinduer i stuen mod haven. Huset er fra 1934, og de gamle vinduer trækker.', 'Mette', 'Lund', 'mette.lund@example.com', 1010, '22411890',
     NOW() - INTERVAL 52 DAY, NOW() - INTERVAL 52 DAY + INTERVAL 1 HOUR, NOW() - INTERVAL 50 DAY, 2),

    ('Tilbud på ny terrasse i lærk, ca. 30 m². Vi vil gerne have den færdig inden sommer.', 'Jonas', 'Holm', 'jonas.holm@example.com', 1011, '31245678',
     NOW() - INTERVAL 55 DAY, NOW() - INTERVAL 55 DAY + INTERVAL 30 MINUTE, NOW() - INTERVAL 55 DAY + INTERVAL 6 HOUR, 4),

    ('Vores tagrender løber over, og der er råd i stern-brædderne. Kan I se på det?', 'Sara', 'Kjær', 'sara.kjaer@example.com', 1012, '40123987',
     NOW() - INTERVAL 58 DAY, NOW() - INTERVAL 57 DAY, NOW() - INTERVAL 55 DAY, 1),

    ('Vi skal have en tilbygning til køkkenet på ca. 15 m². Tegningerne er klar.', 'Kasper', 'Friis', 'kasper.friis@example.com', 1013, '28765432',
     NOW() - INTERVAL 61 DAY, NOW() - INTERVAL 61 DAY + INTERVAL 2 HOUR, NOW() - INTERVAL 60 DAY, 3),

    ('Kan I bygge indbyggede reoler i vores stue? Væggen er ca. 4 meter bred.', 'Ida', 'Mortensen', 'ida.mortensen@example.com', 1014, '51234890',
     NOW() - INTERVAL 64 DAY, NOW() - INTERVAL 63 DAY, NOW() - INTERVAL 62 DAY, 2),

    ('Vi vil gerne have udskiftet vores gamle trappe til første sal med en ny i eg.', 'Henrik', 'Vang', 'henrik.vang@example.com', 1015, '60987123',
     NOW() - INTERVAL 68 DAY, NOW() - INTERVAL 68 DAY + INTERVAL 3 HOUR, NOW() - INTERVAL 67 DAY, 4),

    ('Hej. Vores sommerhus skal have nyt træbeklædning på to facader. Kan I give en pris?', 'Line', 'Bech', 'line.bech@example.com', 1016, '26543210',
     NOW() - INTERVAL 72 DAY, NOW() - INTERVAL 70 DAY, NOW() - INTERVAL 66 DAY, 1),

    ('Vi ønsker en hævet terrasse med trappe ned til haven og et lille rækværk.', 'Rasmus', 'Dahl', 'rasmus.dahl@example.com', 1017, '42345678',
     NOW() - INTERVAL 75 DAY, NOW() - INTERVAL 75 DAY + INTERVAL 1 HOUR, NOW() - INTERVAL 74 DAY, 3),

    ('Kan I lave en ny loftslem og isolere loftet over vores soveværelse?', 'Maria', 'Holt', 'maria.holt@example.com', 1018, '29876543',
     NOW() - INTERVAL 80 DAY, NOW() - INTERVAL 79 DAY, NOW() - INTERVAL 74 DAY, 2),

    ('Vi har brug for nye vinduer i kælderen. Der er fire små vinduer.', 'Thomas', 'Rye', 'thomas.rye@example.com', 1019, '53219876',
     NOW() - INTERVAL 84 DAY, NOW() - INTERVAL 84 DAY + INTERVAL 2 HOUR, NOW() - INTERVAL 82 DAY, 1),

    ('Hej, kan I bygge et overdækket cykelskur med plads til seks cykler?', 'Sofie', 'Lind', 'sofie.lind@example.com', 1020, '27654321',
     NOW() - INTERVAL 90 DAY, NOW() - INTERVAL 90 DAY + INTERVAL 4 HOUR, NOW() - INTERVAL 89 DAY, 4);
