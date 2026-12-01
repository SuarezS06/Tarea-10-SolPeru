CREATE DATABASE solperu;

USE solperu;

CREATE TABLE  procesos
(
    id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
    nombre          VARCHAR(100) NOT NULL,
    objetivo        VARCHAR(200) NOT NULL,
    fecha_votacion  DATE NOT NULL,
    hora_inicio     TIME NOT NULL,
    hora_fin        TIME NOT NULL,
    estado          VARCHAR(20) NOT NULL DEFAULT 'DESHABILITADO',
    create_at       DATETIME NOT NULL DEFAULT NOW(),
    update_at       DATETIME NULL,
    CONSTRAINT pk_procesos PRIMARY KEY (id)
    
) ENGINE = INNODB;

CREATE TABLE trabajadores
(
    id                  INT UNSIGNED NOT NULL AUTO_INCREMENT,
    dni                 CHAR(8) NOT NULL,
    apellidos           VARCHAR(100) NOT NULL,
    nombres             VARCHAR(100) NOT NULL,
    genero              VARCHAR(20) NOT NULL,
    fecha_nacimiento    DATE NOT NULL,
    tipo_contrato       VARCHAR(20) NOT NULL,
    create_at           DATETIME NOT NULL DEFAULT NOW(),
    update_at           DATETIME NULL,
    CONSTRAINT pk_trabajadores PRIMARY KEY (id),
	CONSTRAINT uq_trabajadores_dni UNIQUE (dni)

) ENGINE = INNODB;


CREATE TABLE candidatos
(
    id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
    id_proceso      INT UNSIGNED NOT NULL,
    nombres         VARCHAR(150) NOT NULL,
    slogan          VARCHAR(200) NOT NULL,
    create_at       DATETIME NOT NULL DEFAULT NOW(),
    update_at       DATETIME NULL,
    CONSTRAINT pk_candidatos PRIMARY KEY (id),
    CONSTRAINT uq_candidato_proceso UNIQUE (id, id_proceso),
    CONSTRAINT fk_procesos FOREIGN KEY (id_proceso) REFERENCES procesos(id)

) ENGINE = INNODB;


CREATE TABLE propuestas
(
    id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
    id_candidato    INT UNSIGNED NOT NULL,
    descripcion     TEXT NOT NULL,
    create_at       DATETIME NOT NULL DEFAULT NOW(),
    update_at       DATETIME NULL,
    CONSTRAINT pk_propuestas PRIMARY KEY (id),
    CONSTRAINT fk_candidatos FOREIGN KEY (id_candidato) REFERENCES candidatos(id)

) ENGINE = INNODB;


CREATE TABLE sufragios
(
    id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
    id_proceso      INT UNSIGNED NOT NULL,
    id_trabajador   INT UNSIGNED NOT NULL,
    id_candidato    INT UNSIGNED NOT NULL,
    fecha_voto      DATETIME NOT NULL DEFAULT NOW(),
    CONSTRAINT pk_sufragios PRIMARY KEY (id),
    CONSTRAINT fk_sufragios_procesos FOREIGN KEY (id_proceso) REFERENCES procesos(id),
    CONSTRAINT fk_sufragios_trabajadores FOREIGN KEY (id_trabajador) REFERENCES trabajadores(id),
    CONSTRAINT fk_sufragios_candidatos FOREIGN KEY (id_candidato, id_proceso) REFERENCES candidatos(id, id_proceso),
    CONSTRAINT uq_voto_trabajador_proceso UNIQUE (id_proceso, id_trabajador)

) ENGINE = INNODB;


-- INSERTS TRABAJADORES
INSERT INTO trabajadores
(id, dni, apellidos, nombres, genero, fecha_nacimiento, tipo_contrato)
VALUES
(1, '45829163', 'Garcia Lopez', 'Carlos Alberto', 'MASCULINO', '1995-03-12', 'DIRECTO'),
(2, '73618492', 'Torres Ramirez', 'Maria Fernanda', 'FEMENINO', '1998-06-21', 'DIRECTO'),
(3, '20957381', 'Flores Mendoza', 'Jose Luis', 'MASCULINO', '1992-11-08', 'TERCERO'),
(4, '81462937', 'Rojas Castillo', 'Ana Patricia', 'FEMENINO', '1997-02-15', 'DIRECTO'),
(5, '56371824', 'Vargas Huaman', 'Miguel Angel', 'MASCULINO', '1990-09-30', 'DIRECTO'),
(6, '39184625', 'Quispe Ramos', 'Rosa Elena', 'FEMENINO', '1996-04-17', 'TERCERO'),
(7, '68293514', 'Sanchez Paredes', 'Luis Fernando', 'MASCULINO', '1994-07-25', 'DIRECTO'),
(8, '12584739', 'Mendoza Diaz', 'Carmen Julia', 'FEMENINO', '1999-01-19', 'DIRECTO'),
(9, '94726183', 'Castro Leon', 'Pedro Antonio', 'MASCULINO', '1993-12-05', 'TERCERO'),
(10, '30491857', 'Medina Salas', 'Rocio Isabel', 'FEMENINO', '1995-08-14', 'DIRECTO'),
(11, '57139284', 'Ramirez Soto', 'Jorge Enrique', 'MASCULINO', '1991-05-22', 'DIRECTO'),
(12, '82641593', 'Vasquez Flores', 'Diana Milagros', 'FEMENINO', '1998-10-11', 'TERCERO'),
(13, '19375846', 'Chavez Rivas', 'Andres Felipe', 'MASCULINO', '1996-03-27', 'DIRECTO'),
(14, '64582719', 'Herrera Cruz', 'Lucia Maribel', 'FEMENINO', '1994-06-09', 'DIRECTO'),
(15, '27841695', 'Navarro Peña', 'Roberto Carlos', 'MASCULINO', '1990-12-18', 'TERCERO'),
(16, '90357261', 'Reyes Campos', 'Gabriela Sofia', 'FEMENINO', '1997-07-03', 'DIRECTO'),
(17, '41683927', 'Morales Vega', 'Oscar Daniel', 'MASCULINO', '1993-02-24', 'DIRECTO'),
(18, '75219468', 'Aguilar Rojas', 'Patricia Elena', 'FEMENINO', '1999-09-16', 'TERCERO'),
(19, '63827145', 'Paredes Luna', 'Ricardo Javier', 'MASCULINO', '1992-04-06', 'DIRECTO'),
(20, '28496371', 'Espinoza Silva', 'Claudia Beatriz', 'FEMENINO', '1995-11-29', 'DIRECTO');


-- INSERTS PROCESOS
INSERT INTO procesos
(id, nombre, objetivo, fecha_votacion, hora_inicio, hora_fin, estado)
VALUES
(1, 'Eleccion del Comite de Trabajadores 2026',
 'Elegir a los representantes de los trabajadores.',
 '2026-12-15', '08:00:00', '17:00:00', 'HABILITADO'),

(2, 'Eleccion del Representante de Seguridad 2026',
 'Elegir al representante encargado de promover la seguridad laboral.',
 '2026-12-20', '08:00:00', '16:00:00', 'HABILITADO'),

(3, 'Eleccion del Comite de Bienestar Laboral 2026',
 'Elegir a los representantes responsables del bienestar de los trabajadores.',
 '2026-12-25', '09:00:00', '15:00:00', 'DESHABILITADO');


-- INSERTS CANDIDATOS
INSERT INTO candidatos
(id, id_proceso, nombres, slogan)
VALUES
-- PROCESO 1
(1, 1, 'Carlos Alberto Garcia', 'Unidos por un mejor futuro'),
(2, 1, 'Maria Fernanda Torres', 'Compromiso y transparencia'),
(3, 1, 'Jose Luis Flores', 'Trabajando juntos avanzamos'),

-- PROCESO 2
(4, 2, 'Ana Patricia Rojas', 'Nuevas ideas, mejores resultados'),
(5, 2, 'Miguel Angel Vargas', 'El cambio comienza con nosotros'),
(6, 2, 'Rosa Elena Quispe', 'Un equipo para todos'),

-- PROCESO 3
(7, 3, 'Luis Fernando Sanchez', 'Más oportunidades para todos'),
(8, 3, 'Carmen Julia Mendoza', 'Responsabilidad y compromiso'),
(9, 3, 'Pedro Antonio Castro', 'Juntos construimos el progreso');

-- INSERTS PROPUESTAS
INSERT INTO propuestas
(id_candidato, descripcion)
VALUES
-- CANDIDATO 1
(1, 'Mejorar la comunicación entre trabajadores.'),
(1, 'Promover capacitaciones para todo el personal.'),
(1, 'Implementar actividades de integración.'),

-- CANDIDATO 2
(2, 'Garantizar transparencia en las decisiones.'),
(2, 'Escuchar las necesidades de los trabajadores.'),
(2, 'Promover el reconocimiento al buen desempeño.'),

-- CANDIDATO 3
(3, 'Mejorar las condiciones de trabajo.'),
(3, 'Organizar reuniones periódicas de coordinación.'),
(3, 'Fomentar el trabajo en equipo.'),

-- CANDIDATO 4
(4, 'Desarrollar programas de capacitación.'),
(4, 'Mejorar los canales de comunicación.'),
(4, 'Impulsar actividades recreativas.'),

-- CANDIDATO 5
(5, 'Promover nuevas oportunidades laborales.'),
(5, 'Mejorar los espacios de trabajo.'),
(5, 'Reconocer el esfuerzo de los trabajadores.'),

-- CANDIDATO 6
(6, 'Fortalecer la participación de los trabajadores.'),
(6, 'Organizar campañas de bienestar.'),
(6, 'Mejorar la coordinación entre áreas.'),

-- CANDIDATO 7
(7, 'Impulsar proyectos de mejora continua.'),
(7, 'Promover capacitaciones tecnológicas.'),
(7, 'Facilitar la participación en las decisiones.'),

-- CANDIDATO 8
(8, 'Fomentar la igualdad de oportunidades.'),
(8, 'Mejorar la comunicación interna.'),
(8, 'Organizar actividades de integración.'),

-- CANDIDATO 9
(9, 'Mejorar los recursos de trabajo.'),
(9, 'Promover el desarrollo profesional.'),
(9, 'Fortalecer el compromiso institucional.');



