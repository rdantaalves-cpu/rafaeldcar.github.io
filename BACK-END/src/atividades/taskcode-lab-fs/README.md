# TaskCode Lab — módulo `fs` do Node.js

Atividade de Codificação para Backend baseada no material `taskcode-lab-fs.pptx`. Demonstra leitura e escrita de arquivos JSON com `node:fs/promises`, sem dependências externas. Inclui os exemplos de tarefas e produtos enviados, operações de cadastro/consulta/atualização/remoção e os dez desafios de manipulação de tarefas do material.

## Requisitos

- Node.js 18 ou superior.
- Não precisa instalar pacotes.

## Executar

No PowerShell, na pasta `BACK-END`:

```powershell
node src/atividades/taskcode-lab-fs/index.js tasks list
node src/atividades/taskcode-lab-fs/index.js products list
```

O programa usa os arquivos em `src/atividades/taskcode-lab-fs/data/`. As alterações são gravadas nesses arquivos JSON.

## Comandos para tarefas

```powershell
node src/atividades/taskcode-lab-fs/index.js tasks list
node src/atividades/taskcode-lab-fs/index.js tasks completed
node src/atividades/taskcode-lab-fs/index.js tasks add "Ler documentação do fs" "Revisar readFile e writeFile" alta
node src/atividades/taskcode-lab-fs/index.js tasks complete 1
node src/atividades/taskcode-lab-fs/index.js tasks rename 1 "Estudar o módulo fs"
node src/atividades/taskcode-lab-fs/index.js tasks delete 5
node src/atividades/taskcode-lab-fs/index.js tasks priority alta
node src/atividades/taskcode-lab-fs/index.js tasks update 1 '{"description":"Praticar operações de arquivo","priority":"média","tags":["node","fs"]}'
node src/atividades/taskcode-lab-fs/index.js tasks toggle 1
```

As operações implementam: listar todas, filtrar concluídas, adicionar com ID automático, marcar como concluída, atualizar título, remover por ID, filtrar por prioridade, atualizar múltiplos campos, impedir colisão de IDs e alternar o status. Alterações em tarefas atualizam `updatedAt`.

## Comandos para produtos

```powershell
node src/atividades/taskcode-lab-fs/index.js products list
node src/atividades/taskcode-lab-fs/index.js products available
node src/atividades/taskcode-lab-fs/index.js products get 2
node src/atividades/taskcode-lab-fs/index.js products add "Mocha" 10.5 "Café com chocolate"
node src/atividades/taskcode-lab-fs/index.js products update 2 '{"price":7,"available":false}'
node src/atividades/taskcode-lab-fs/index.js products delete 4
```

IDs são inteiros positivos e os novos registros recebem o próximo ID disponível. Entradas inválidas, JSON malformado e IDs inexistentes são informados sem sobrescrever dados válidos. O programa grava primeiro um arquivo temporário e depois o renomeia, reduzindo o risco de deixar o JSON incompleto durante uma gravação.
