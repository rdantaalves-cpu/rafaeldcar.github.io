# Att01 — `ALTER TABLE`

Resolução da atividade de Banco de Dados em SQL para MySQL 8+ / MariaDB. O arquivo [att01-alter-table.sql](./att01-alter-table.sql) contém a criação da tabela inicial, os dez exercícios, o desafio final e comandos para conferir as estruturas resultantes.

## Como executar

Selecione primeiro um banco de dados de exercícios vazio no cliente MySQL, depois execute o arquivo inteiro:

```sql
SOURCE caminho/para/att01-alter-table.sql;
```

O script cria tabelas e altera nomes de tabelas/colunas, portanto não o execute em um banco com tabelas `funcionarios`, `colaboradores`, `produtos` ou `itens_estoque` que contenham dados a preservar.

## Observações

- O `CREATE TABLE funcionarios` inicial já declara `id` como chave primária. O passo 5 consulta `information_schema` e só tenta adicionar a chave se ela estiver ausente.
- A coluna `email NOT NULL` é criada enquanto a tabela está vazia, conforme o roteiro. Em uma tabela com linhas existentes, seria necessário preencher os emails antes de impor `NOT NULL`.
- No MySQL, `BOOLEAN` é sinônimo de `TINYINT(1)`; `DEFAULT TRUE` grava o valor verdadeiro por padrão.
- `CHANGE COLUMN` exige que o tipo da coluna renomeada seja informado novamente, por isso o script preserva `VARCHAR(50)` em `funcao`.
- A ordem do índice é depois do rename; ele é criado como `idx_colaboradores_nome` na tabela final `colaboradores`.
