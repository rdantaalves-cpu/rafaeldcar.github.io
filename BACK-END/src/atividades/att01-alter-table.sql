-- Att01 - ALTER TABLE
-- Dialeto: MySQL 8+ / MariaDB.
-- Execute em um banco de dados de exercícios vazio.

-- Estrutura inicial solicitada no enunciado.
CREATE TABLE funcionarios (
    id INT PRIMARY KEY,
    nome VARCHAR(100),
    cargo VARCHAR(50),
    salario DECIMAL(10, 2)
);

-- 1. Adicionar data_admissao depois de nome.
ALTER TABLE funcionarios
    ADD COLUMN data_admissao DATE AFTER nome;

-- 2. Aumentar a precisão da coluna salario.
ALTER TABLE funcionarios
    MODIFY COLUMN salario DECIMAL(12, 2);

-- 3. Renomear cargo para funcao, preservando o tipo VARCHAR(50).
ALTER TABLE funcionarios
    CHANGE COLUMN cargo funcao VARCHAR(50);

-- 4. Remover data_admissao.
ALTER TABLE funcionarios
    DROP COLUMN data_admissao;

-- 5. A tabela foi criada com PRIMARY KEY (id), portanto a chave já existe.
-- A verificação abaixo também funciona se o passo de criação for adaptado
-- para uma tabela que ainda não possua chave primária.
SET @chave_primaria_existe = (
    SELECT COUNT(*)
    FROM information_schema.table_constraints
    WHERE constraint_schema = DATABASE()
      AND table_name = 'funcionarios'
      AND constraint_type = 'PRIMARY KEY'
);
SET @comando_chave_primaria = IF(
    @chave_primaria_existe = 0,
    'ALTER TABLE funcionarios ADD PRIMARY KEY (id)',
    'SELECT ''A tabela funcionarios já possui chave primária.'' AS resultado'
);
PREPARE stmt_chave_primaria FROM @comando_chave_primaria;
EXECUTE stmt_chave_primaria;
DEALLOCATE PREPARE stmt_chave_primaria;

-- 6. Adicionar email como NOT NULL.
-- O script começa com a tabela vazia; em uma tabela populada, preencha os
-- emails existentes antes de aplicar esta restrição.
ALTER TABLE funcionarios
    ADD COLUMN email VARCHAR(100) NOT NULL;

-- 7. Permitir valores nulos em email.
ALTER TABLE funcionarios
    MODIFY COLUMN email VARCHAR(100) NULL;

-- 8. Adicionar ativo com valor padrão TRUE.
ALTER TABLE funcionarios
    ADD COLUMN ativo BOOLEAN NOT NULL DEFAULT TRUE;

-- 9. Renomear a tabela.
RENAME TABLE funcionarios TO colaboradores;

-- 10. Criar índice para pesquisas pelo nome.
CREATE INDEX idx_colaboradores_nome
    ON colaboradores (nome);

-- Conferir a estrutura e o índice criados.
SHOW CREATE TABLE colaboradores;
SHOW INDEX FROM colaboradores;


-- Desafio final
CREATE TABLE produtos (
    codigo INT PRIMARY KEY,
    descricao VARCHAR(200),
    preco DECIMAL(10, 2)
);

-- 1. Adicionar estoque.
ALTER TABLE produtos
    ADD COLUMN estoque INT;

-- 2. Alterar descricao para TEXT.
ALTER TABLE produtos
    MODIFY COLUMN descricao TEXT;

-- 3. Remover preco.
ALTER TABLE produtos
    DROP COLUMN preco;

-- 4. Adicionar novamente preco com valor padrão 10.00.
ALTER TABLE produtos
    ADD COLUMN preco DECIMAL(10, 2) DEFAULT 10.00;

-- 5. Renomear a tabela.
RENAME TABLE produtos TO itens_estoque;

-- Conferir a estrutura final.
SHOW CREATE TABLE itens_estoque;
