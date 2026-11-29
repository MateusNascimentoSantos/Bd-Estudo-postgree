# Banco de Dados: aula completa para a prova de 03/12

Nov 29, 2026 · @Mateus

Este material cobre os 6 slides do professor Victor Ströele, com todo o SQL testado em PostgreSQL 16. Para a prova escrita sem consulta, dedique a maior parte do tempo às seções 3 a 10 (criar tabela, INSERT, SELECT, JOIN) e leia triggers e segurança como conceito.

## 1. Como estudar e o que cai

A prova é escrita e sem consulta, então você precisa escrever SQL de cabeça: a sintaxe é o que mais pesa, e entender o porquê de cada cláusula é o que evita errar. Cada seção traz teoria curta, exemplos que rodam, exercícios e a resposta logo abaixo (cubra a resposta e tente antes).

| Bloco da ementa | Peso para você | Seções |
| --- | --- | --- |
| CREATE TABLE, restrições, ALTER TABLE | Alto | 3, 4, 5 |
| INSERT, UPDATE, DELETE | Alto | 6 |
| SELECT, JOIN, GROUP BY, subconsultas | Alto | 7, 8, 9, 10 |
| Funções e triggers | Médio (saber escrever o básico) | 11, 12 |
| Views, transações, segurança, índices | Conceitual | 13 |
| BD orientado a objetos, objeto-relacional, SQL-3 | Conceitual, fora dos slides enviados | 16 |

**Plano sugerido até quinta (03/12), pensando em pouco tempo livre à noite:**

1. Domingo e segunda: seções 3, 4, 5 e 6 (criar, alterar, inserir). Refaça o laboratório da farmácia sem olhar.
2. Terça: seções 7, 8, 9 e 10 (SELECT, JOIN, agregação, subconsultas). É o bloco com mais exercícios.
3. Quarta: seções 11, 12, 13 e 16 (leitura) e o simulado da seção 14, cronometrado.
4. Quinta de manhã: só a cola da seção 15.

**Convenções deste material.** Os nomes de tabelas e colunas seguem os slides (empregado, departamento, fornecedor, peca, fabricante, produto, venda...). Os resultados mostrados foram obtidos rodando o código em PostgreSQL 16. Se quiser praticar de verdade, use a página do laboratório que o professor passou (victorstroele.github.io/lab-sql) ou qualquer PostgreSQL.

## 2. Visão geral do SQL

SQL é a linguagem padrão dos SGBDs relacionais e serve para definir estruturas, manipular dados, controlar acesso e controlar transações. Cada SGBD (PostgreSQL, Oracle, SQL Server, MySQL) altera um pouco a sintaxe; os slides e este material usam **PostgreSQL**.

| Grupo | Para que serve | Comandos |
| --- | --- | --- |
| DDL (Data Definition Language) | Criar, alterar e apagar estruturas | CREATE, ALTER, DROP |
| DML (Data Manipulation Language) | Ler e modificar os dados (CRUD: Create, Read, Update, Delete) | INSERT, SELECT, UPDATE, DELETE |
| DCL (Data Control Language) | Privilégios dos usuários do banco | GRANT, REVOKE |
| Transaction Control | Efetivar ou desfazer alterações | COMMIT, ROLLBACK, SAVEPOINT |

**Tipos de dados mais comuns no PostgreSQL** (a lista varia por SGBD):

| Categoria | Tipos |
| --- | --- |
| Numéricos | integer, bigint, numeric(p,q), serial, bigserial |
| Monetários | money |
| Caracteres | varchar(n), char(n), text |
| Data e hora | timestamp, time, date |
| Outros | boolean, bytea (arquivo binário) |

Três detalhes que caem: `numeric(10,2)` guarda até 10 dígitos no total, sendo 2 depois da vírgula; `serial` é um inteiro que o banco incrementa sozinho a cada INSERT; `char(n)` completa com espaços até n caracteres e `varchar(n)` guarda só o que foi informado, até n.

**As propriedades ACID** (detalhadas na seção 13) são Atomicidade, Consistência, Isolamento e Durabilidade: as garantias de confiabilidade de uma transação.

### Exercício 2.1

Classifique cada comando em DDL, DML, DCL ou Transaction Control: `ALTER TABLE`, `DELETE`, `GRANT`, `ROLLBACK`, `CREATE VIEW`, `SELECT`.

**Resposta:** ALTER TABLE = DDL; DELETE = DML; GRANT = DCL; ROLLBACK = Transaction Control; CREATE VIEW = DDL (cria estrutura); SELECT = DML (consulta).

### Exercício 2.2

Qual a diferença entre DELETE e DROP TABLE?

**Resposta:** DELETE é DML: remove linhas (todas, se não houver WHERE) e a estrutura da tabela permanece. DROP TABLE é DDL: destrói a tabela inteira, estrutura e dados. (Extra: `TRUNCATE tabela` esvazia a tabela de uma vez e também mantém a estrutura.)

## 3. CREATE TABLE e restrições

CREATE TABLE define o nome da tabela, as colunas com seus tipos e as regras que os dados precisam respeitar (restrições de integridade). É a questão mais provável de cair e a mais fácil de acertar se você decorar o molde.

### 3.1 O molde

```sql
CREATE TABLE nomeTabela (
  nomeColuna1 tipo [tamanho] [DEFAULT valor] [restrições],
  nomeColuna2 tipo [tamanho] [DEFAULT valor] [restrições],
  ...
);
```

- **nomeTabela**: identificador único (em SGBDs com SCHEMAS, o mesmo nome pode existir em schemas diferentes). **nomeColuna** é único dentro da tabela, mas tabelas diferentes podem repetir o nome.
- **Tamanho**: opcional e depende do tipo. `integer` não precisa; `varchar` em geral precisa.
- **DEFAULT**: valor usado quando o INSERT não informa a coluna.

| Restrição | O que garante |
| --- | --- |
| NOT NULL | A coluna não aceita valor nulo (o padrão é aceitar NULL) |
| UNIQUE | A coluna, ou a combinação de colunas, não repete valores |
| PRIMARY KEY | Identifica a linha: única e não nula; pode ser composta por várias colunas |
| FOREIGN KEY | A coluna só aceita valores que existem na chave primária de outra tabela |
| CHECK | Rejeita valores que violem a condição (regra de negócio) |

### 3.2 Exemplo dos slides

```sql
CREATE TABLE empregado (
  codigo      varchar(6)   NOT NULL,
  nome        varchar(100) NOT NULL,
  idade       integer      NOT NULL,
  habilitacao integer,
  cpf         integer      NOT NULL UNIQUE,
  logradouro  varchar(50)  NOT NULL,
  numero      integer      NOT NULL,
  complemento varchar(10),
  cidade      varchar(30)  DEFAULT 'Juiz de Fora' NOT NULL,
  salario     float        DEFAULT 0 CHECK (salario >= 0),
  codigo_departamento varchar(6) NOT NULL REFERENCES departamento(codigo),
  PRIMARY KEY (codigo)
);
```

Repare nas três formas de escrever restrição: **na própria coluna** (`NOT NULL UNIQUE`, `CHECK (...)`, `REFERENCES tabela(coluna)` para chave estrangeira) e **no fim da tabela** (`PRIMARY KEY (codigo)`, obrigatório quando a chave é composta). A tabela `departamento` precisa existir antes, porque a chave estrangeira aponta para ela.

### 3.3 A boa prática do professor: CREATE enxuto e ALTER para as restrições

No CREATE TABLE ficam só os tipos, `NOT NULL` e `DEFAULT`. As demais restrições entram depois com ALTER TABLE, cada uma com um **nome padronizado** (pk\_..., fk\_..., un\_..., ck\_...). O código fica mais limpo e você consegue remover a restrição pelo nome.

```sql
CREATE TABLE departamento (
  codigo integer      NOT NULL,
  nome   varchar(100) NOT NULL
);
ALTER TABLE departamento ADD CONSTRAINT pk_departamento PRIMARY KEY (codigo);

CREATE TABLE empregado (
  codigo  serial        NOT NULL,
  nome    varchar(100)  NOT NULL,
  idade   integer       NOT NULL,
  habilitacao varchar(20),
  cidade  varchar(30)   DEFAULT 'Juiz de Fora' NOT NULL,
  salario numeric(10,2) NOT NULL,
  codigo_departamento integer NOT NULL
);
ALTER TABLE empregado ADD CONSTRAINT pk_empregado PRIMARY KEY (codigo);
ALTER TABLE empregado ADD CONSTRAINT fk_emp_depto
  FOREIGN KEY (codigo_departamento) REFERENCES departamento (codigo);
ALTER TABLE empregado ADD CONSTRAINT ck_salario CHECK (salario >= 450.00);
```

Se uma pergunta da prova disser "crie a tabela X com as restrições Y", qualquer um dos dois estilos vale. Prefira o que você consegue escrever sem erro; o estilo com ALTER só é obrigatório se o enunciado pedir.

### 3.4 Do modelo ER para o modelo relacional (regras que o laboratório cobra)

| No diagrama ER | No modelo relacional |
| --- | --- |
| Entidade | Uma tabela; o atributo identificador vira PRIMARY KEY |
| Relacionamento 1:N | A chave primária do lado 1 vira chave estrangeira na tabela do lado N (Fabricante 1:N Produto: `produto.cgc`) |
| Relacionamento N:N | Tabela própria, com as chaves das duas entidades (juntas formam a PK) mais os atributos do relacionamento (Perfumaria x Venda: `perfumaria_venda` com quantidade e imposto) |
| Especialização (Produto, Medicamento, Perfumaria) | A tabela filha tem como PK a mesma chave do pai, e essa PK é também FK para o pai |
| Atributo composto ou entidade dependente | Chave composta (ex.: receita médica identificada por `crm` + `numero`) |

### Exercício 3.1

Crie o banco de uma escola. Aluno tem matrícula (chave), nome, data de nascimento, e-mail (sem repetição) e cidade (padrão 'Juiz de Fora'). Disciplina tem código (chave), nome e carga horária (maior que zero). A matrícula de um aluno numa disciplina em um semestre tem nota de 0 a 100; um aluno não pode se matricular duas vezes na mesma disciplina no mesmo semestre. Se o aluno for apagado, suas matrículas somem; uma disciplina com matrículas não pode ser apagada.

**Resposta:**

```sql
CREATE TABLE aluno (
  matricula       varchar(10)  NOT NULL,
  nome            varchar(100) NOT NULL,
  data_nascimento date,
  email           varchar(100),
  cidade          varchar(50)  DEFAULT 'Juiz de Fora'
);
CREATE TABLE disciplina (
  codigo        varchar(10)  NOT NULL,
  nome          varchar(100) NOT NULL,
  carga_horaria integer      NOT NULL
);
CREATE TABLE matricula (
  matricula_aluno   varchar(10) NOT NULL,
  codigo_disciplina varchar(10) NOT NULL,
  semestre          varchar(6)  NOT NULL,
  nota              numeric(5,2)
);

ALTER TABLE aluno ADD CONSTRAINT pk_aluno PRIMARY KEY (matricula);
ALTER TABLE aluno ADD CONSTRAINT un_aluno_email UNIQUE (email);
ALTER TABLE disciplina ADD CONSTRAINT pk_disciplina PRIMARY KEY (codigo);
ALTER TABLE disciplina ADD CONSTRAINT ck_carga CHECK (carga_horaria > 0);
ALTER TABLE matricula ADD CONSTRAINT pk_matricula
  PRIMARY KEY (matricula_aluno, codigo_disciplina, semestre);
ALTER TABLE matricula ADD CONSTRAINT fk_mat_aluno
  FOREIGN KEY (matricula_aluno) REFERENCES aluno (matricula)
  ON UPDATE CASCADE ON DELETE CASCADE;
ALTER TABLE matricula ADD CONSTRAINT fk_mat_disc
  FOREIGN KEY (codigo_disciplina) REFERENCES disciplina (codigo)
  ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE matricula ADD CONSTRAINT ck_nota CHECK (nota BETWEEN 0 AND 100);
```

Testando, o banco rejeita exatamente o que a regra proíbe: e-mail repetido (UNIQUE), carga horária 0 e nota 150 (CHECK), mesma matrícula duas vezes no semestre (PK composta), aluno inexistente (FK) e apagar disciplina com matrículas (RESTRICT). Apagar o aluno `202601` remove suas matrículas junto (CASCADE).

### Exercício 3.2

Por que o comando abaixo falha, e como consertar?

```sql
CREATE TABLE matricula (
  aluno varchar(10) REFERENCES aluno(matricula),
  nota  integer
);
-- executado ANTES de criar a tabela aluno
```

**Resposta:** a tabela `aluno` ainda não existe (erro `relation "aluno" does not exist`). A ordem de criação importa: primeiro as tabelas referenciadas (as "pai"), depois as que têm FOREIGN KEY. Alternativa: criar todas sem FK e adicionar as chaves estrangeiras no fim com ALTER TABLE. Outra causa comum de erro: a FK precisa apontar para uma coluna que seja PRIMARY KEY ou UNIQUE na tabela pai.

## 4. ALTER TABLE: evoluindo o esquema e as restrições

ALTER TABLE muda a estrutura de uma tabela que já existe (colunas e restrições) sem recriá-la. O padrão de todos os comandos é `ALTER TABLE tabela <ação>`.

### 4.1 Colunas

```sql
-- adicionar coluna
ALTER TABLE departamento ADD quantidade_empregado integer NOT NULL;
-- alterar o valor default
ALTER TABLE departamento ALTER COLUMN quantidade_empregado SET DEFAULT 0;
-- alterar o tipo de dados
ALTER TABLE departamento ALTER COLUMN quantidade_empregado TYPE numeric(10,2);
-- tornar obrigatória
ALTER TABLE departamento ALTER COLUMN quantidade_empregado SET NOT NULL;

-- retirar o default
ALTER TABLE cliente ALTER COLUMN idade DROP DEFAULT;
-- retirar a obrigatoriedade
ALTER TABLE cliente ALTER COLUMN idade DROP NOT NULL;
-- remover coluna
ALTER TABLE cliente DROP COLUMN nome_completo;
-- renomear coluna
ALTER TABLE cliente RENAME COLUMN nome TO nome_completo;
-- renomear tabela
ALTER TABLE tbl_cliente RENAME TO cliente;
```

**Duas regras que o professor destaca (e que caem como pergunta):**

- Ao mudar o tipo de uma coluna, o novo tipo tem que comportar o anterior. Não dá para ir de varchar para integer se existem letras gravadas (no PostgreSQL, mesmo com números, é preciso `TYPE integer USING coluna::integer`).
- Ao mudar de NULL para NOT NULL, nenhuma linha pode ter valor nulo naquela coluna; senão a mudança é recusada (`column contains null values`).

**Como adicionar uma coluna NOT NULL numa tabela que já tem dados** (item b do laboratório): a linha antiga ficaria nula, então o comando direto falha. Três saídas:

```sql
-- saída 1: em três passos
ALTER TABLE venda ADD COLUMN cpf varchar(50);
UPDATE venda SET cpf = '00000000000' WHERE cpf IS NULL;
ALTER TABLE venda ALTER COLUMN cpf SET NOT NULL;

-- saída 2: ja com valor padrão para as linhas existentes
ALTER TABLE venda ADD COLUMN cpf varchar(50) NOT NULL DEFAULT '00000000000';
```

### 4.2 UNIQUE e PRIMARY KEY

```sql
ALTER TABLE cliente ADD CONSTRAINT un_cpf UNIQUE (cpf);
ALTER TABLE cliente ADD CONSTRAINT un_cpf_nome UNIQUE (cpf, nome);  -- a combinação não repete
ALTER TABLE cliente DROP CONSTRAINT un_cpf;

ALTER TABLE cliente   ADD CONSTRAINT pk_cliente PRIMARY KEY (codigo);
ALTER TABLE dependente ADD CONSTRAINT pk_dependente PRIMARY KEY (numero, codigo_empregado);
ALTER TABLE cliente DROP CONSTRAINT pk_cliente;
```

UNIQUE em duas colunas significa que o **par** não pode se repetir, e não que cada coluna seja única sozinha. Os SGBDs criam índices automaticamente para PK e UNIQUE.

### 4.3 FOREIGN KEY e o que fazer quando o pai muda

Ao criar uma chave estrangeira você escolhe o que acontece com as linhas filhas quando o valor referenciado na tabela pai é **alterado** (`ON UPDATE`) ou **apagado** (`ON DELETE`):

| Ação | Efeito nas linhas filhas |
| --- | --- |
| NO ACTION (padrão) | Não deixa apagar nem alterar o pai se existir filho referenciando; dá erro |
| RESTRICT | Igual na prática: bloqueia a operação |
| CASCADE | Propaga: se o pai muda, o valor da FK muda junto; se o pai é apagado, as linhas filhas também são apagadas |
| SET NULL | A coluna da FK nas linhas filhas vira NULL |
| SET DEFAULT | A FK vira o valor DEFAULT da coluna; se esse valor não existir no pai, a operação é abortada |

```sql
ALTER TABLE empregado ADD CONSTRAINT fk_emp_depto
  FOREIGN KEY (codigo_departamento) REFERENCES departamento (codigo)
  ON UPDATE SET NULL ON DELETE SET NULL;

-- outras combinações dos slides
--   ON UPDATE CASCADE ON DELETE CASCADE
--   ON UPDATE CASCADE ON DELETE RESTRICT
--   ON UPDATE SET DEFAULT ON DELETE SET DEFAULT
--   ON UPDATE CASCADE ON DELETE SET DEFAULT
```

O banco testado confirma o comportamento. Com pais `1, 2, 99` e três tabelas filhas (uma por ação), apagar o pai `1` deixa: filha SET NULL com `NULL`; filha CASCADE com a linha apagada; filha SET DEFAULT apontando para `99`. Depois, trocar o pai `2` por `5` deixa: SET NULL com `NULL`; CASCADE e SET DEFAULT acompanhando o novo valor `5` quando a regra de UPDATE é CASCADE.

### 4.4 CHECK

```sql
ALTER TABLE empregado ADD CONSTRAINT ck_salario CHECK (salario > 450.00);
ALTER TABLE empregado ADD CONSTRAINT ck_sexo    CHECK (sexo IN ('M','F'));
ALTER TABLE empregado DROP CONSTRAINT ck_salario;
ALTER TABLE empregado DROP CONSTRAINT ck_sexo;
```

Perguntas dos slides: se o salário do empregado 1 for alterado para 300,00, o UPDATE é rejeitado, porque viola `ck_salario`. Se inserirmos um empregado com sexo 'Masculino', o INSERT é rejeitado pela restrição `ck_sexo` (no teste, como a coluna era `char(1)`, o erro veio antes, por tamanho do valor; com `varchar(10)` seria a violação do CHECK). Em qualquer caso, a linha não entra.

**Truque do PostgreSQL para o item (c) do laboratório.** Se a tabela já tem linhas antigas que violam o CHECK novo, o ADD CONSTRAINT falha (`is violated by some row`). Com `NOT VALID` a regra passa a valer só para linhas novas:

```sql
ALTER TABLE receita_medica ADD CONSTRAINT ck_receita_data
  CHECK (data >= current_date - interval '6 months') NOT VALID;
```

### 4.5 Desabilitando restrições (carga em massa e restore)

| SGBD | Desabilitar | Reabilitar |
| --- | --- | --- |
| Oracle | `ALTER TABLE employees DISABLE CONSTRAINT emp_emp_id_pk CASCADE;` (CASCADE desativa as dependentes) | `ENABLE CONSTRAINT ...` |
| SQL Server | `ALTER TABLE empregado NOCHECK CONSTRAINT fk_departamento;` | `ALTER TABLE empregado CHECK CONSTRAINT fk_departamento;` |
| MySQL | `SET FOREIGN_KEY_CHECKS = 0;` (vale para todas as FKs do banco ativo) | `SET FOREIGN_KEY_CHECKS = 1;` |

**Atenção:** o slide afirma que `NOCHECK` e `CHECK` funcionam também no PostgreSQL, mas no PostgreSQL 16 que usei o `NOCHECK` dá erro de sintaxe. Na prova, responda como o professor ensinou (NOCHECK/CHECK no SQL Server, DISABLE no Oracle). Se quiser o equivalente real no PostgreSQL: `ALTER TABLE empregado DISABLE TRIGGER ALL;` (e `ENABLE TRIGGER ALL;`), que desliga a checagem das chaves estrangeiras e exige superusuário.

### Exercício 4.1

Dada `produto(numero, nome_comercial, preco_unitario, cgc)`, escreva os comandos: (a) adicionar a coluna `categoria varchar(30)` obrigatória com padrão 'GERAL'; (b) impedir dois produtos com o mesmo `nome_comercial`; (c) garantir `preco_unitario > 0`; (d) criar a FK de `cgc` para `fabricante(cgc)` de modo que, ao apagar o fabricante, o `cgc` do produto fique nulo; (e) renomear `nome_comercial` para `nome`; (f) remover a restrição do item (b).

**Resposta:**

```sql
ALTER TABLE produto ADD COLUMN categoria varchar(30) NOT NULL DEFAULT 'GERAL';
ALTER TABLE produto ADD CONSTRAINT un_produto_nome UNIQUE (nome_comercial);
ALTER TABLE produto ADD CONSTRAINT ck_preco CHECK (preco_unitario > 0);
ALTER TABLE produto ADD CONSTRAINT fk_produto_fabricante
  FOREIGN KEY (cgc) REFERENCES fabricante (cgc) ON DELETE SET NULL;
ALTER TABLE produto RENAME COLUMN nome_comercial TO nome;
ALTER TABLE produto DROP CONSTRAINT un_produto_nome;
```

Observação: renomear a coluna não quebra a UNIQUE (ela acompanha a coluna); o `DROP CONSTRAINT` usa o **nome da restrição**, e é por isso que nomear as constraints é boa prática.

### Exercício 4.2

A tabela `departamento` tem `(1, Financeiro)` e `(3, Pessoal)`; `empregado` tem José no depto 1 e Rafael no depto 3. Para cada regra de FK abaixo, o que acontece ao executar `DELETE FROM departamento WHERE codigo = 1;` e depois `UPDATE departamento SET codigo = 5 WHERE codigo = 3;`?

**Resposta:**

| Regra | DELETE do depto 1 | UPDATE do depto 3 para 5 |
| --- | --- | --- |
| NO ACTION / RESTRICT | Erro: José ainda referencia o depto | Erro: Rafael ainda referencia o 3 |
| CASCADE | O depto 1 e o empregado José são apagados | O depto vira 5 e Rafael passa a ter 5 |
| SET NULL | José fica com departamento NULL | Rafael fica com departamento NULL |
| SET DEFAULT | José recebe o valor DEFAULT (se ele existir no pai; senão, erro) | Idem para Rafael |

## 5. Laboratório da farmácia, resolvido

O laboratório (arquivo 12\_Laboratorio\_Neon) pede para transformar um modelo ER de farmácia em tabelas, validar as restrições com INSERTs que devem funcionar ou falhar e depois evoluir o esquema. É um bom molde para questão de prova, então refaça-o sem olhar. Todo o script abaixo rodou no PostgreSQL 16.

**Entidades do enunciado:** Produto (número, nome comercial, tipo de embalagem, quantidade, preço unitário), Fabricante (CGC, nome, endereço), Medicamento (tarja, fórmula), Perfumaria (tipo), Venda (data, número da nota, nome e cidade do cliente), Receita Médica (CRM, número, data, nome do médico) e os relacionamentos PerfumariaVenda e MedicamentoReceitaVenda (quantidade, imposto). Regra do enunciado: **todas as chaves são `varchar(50)`**.

**Decisões de modelagem:** Fabricante 1:N Produto (FK `cgc` em produto); Medicamento e Perfumaria são especializações de Produto (PK = FK para produto); PerfumariaVenda é N:N entre perfumaria e venda; MedicamentoReceitaVenda liga medicamento, venda e (opcionalmente) a receita, que tem chave composta crm + número. Os nomes das colunas das tabelas associativas eu deduzi (os slides só confirmam `perfumaria_venda.numero_perfume`); no laboratório real use os nomes que a página exigir.

### 5.1 Create\_Schema.sql

No laboratório cada grupo tem um schema com o código do grupo (ex.: g07); troque `NOME_SCHEMA` por ele. Aqui uso `SET search_path` para não repetir o prefixo.

```sql
SET search_path TO g07;

CREATE TABLE fabricante (
  cgc      varchar(50) NOT NULL,
  nome     varchar(50) NOT NULL,
  endereco varchar(50),
  CONSTRAINT pk_fabricante PRIMARY KEY (cgc)
);
CREATE TABLE produto (
  numero         varchar(50) NOT NULL,
  nome_comercial varchar(50) NOT NULL,
  tipo_embalagem varchar(50),
  quantidade     integer,
  preco_unitario numeric(10,2),
  cgc            varchar(50),
  CONSTRAINT pk_produto PRIMARY KEY (numero),
  CONSTRAINT fk_produto_fabricante FOREIGN KEY (cgc) REFERENCES fabricante (cgc)
);
CREATE TABLE medicamento (
  numero  varchar(50) NOT NULL,
  tarja   varchar(50),
  formula varchar(50),
  CONSTRAINT pk_medicamento PRIMARY KEY (numero),
  CONSTRAINT fk_medicamento_produto FOREIGN KEY (numero) REFERENCES produto (numero)
);
CREATE TABLE perfumaria (
  numero varchar(50) NOT NULL,
  tipo   varchar(50),
  CONSTRAINT pk_perfumaria PRIMARY KEY (numero),
  CONSTRAINT fk_perfumaria_produto FOREIGN KEY (numero) REFERENCES produto (numero)
);
CREATE TABLE venda (
  numero_nota    varchar(50) NOT NULL,
  data           date        NOT NULL,
  nome_cliente   varchar(50),
  cidade_cliente varchar(50),
  CONSTRAINT pk_venda PRIMARY KEY (numero_nota)
);
CREATE TABLE receita_medica (
  crm         varchar(50) NOT NULL,
  numero      varchar(50) NOT NULL,
  data        date        NOT NULL,
  nome_medico varchar(50),
  CONSTRAINT pk_receita_medica PRIMARY KEY (crm, numero)
);
CREATE TABLE perfumaria_venda (
  numero_perfume varchar(50) NOT NULL,
  numero_nota    varchar(50) NOT NULL,
  quantidade     integer,
  imposto        numeric(10,2),
  CONSTRAINT pk_perfumaria_venda PRIMARY KEY (numero_perfume, numero_nota),
  CONSTRAINT fk_pv_perfumaria FOREIGN KEY (numero_perfume) REFERENCES perfumaria (numero),
  CONSTRAINT fk_pv_venda      FOREIGN KEY (numero_nota)    REFERENCES venda (numero_nota)
);
CREATE TABLE medicamento_receita_venda (
  numero_medicamento varchar(50) NOT NULL,
  numero_nota        varchar(50) NOT NULL,
  crm                varchar(50),
  numero_receita     varchar(50),
  quantidade         integer,
  imposto            numeric(10,2),
  CONSTRAINT pk_mrv PRIMARY KEY (numero_medicamento, numero_nota),
  CONSTRAINT fk_mrv_medicamento FOREIGN KEY (numero_medicamento) REFERENCES medicamento (numero),
  CONSTRAINT fk_mrv_venda       FOREIGN KEY (numero_nota)        REFERENCES venda (numero_nota),
  CONSTRAINT fk_mrv_receita     FOREIGN KEY (crm, numero_receita) REFERENCES receita_medica (crm, numero)
);
```

**Ordem de criação:** primeiro as tabelas que ninguém referencia (fabricante, venda, receita\_medica), depois produto, depois medicamento e perfumaria (dependem de produto) e por fim as duas tabelas associativas. A FK composta `(crm, numero_receita)` aponta para a PK composta de receita\_medica; deixar as duas colunas nulas significa "vendido sem receita".

### 5.2 Verificação das restrições

```sql
-- casos de sucesso
insert into fabricante (cgc, nome, endereco) values ('ABCD','A','Rua X');
insert into fabricante (cgc, nome, endereco) values ('EFGH','B','Rua Y');
insert into produto (numero, nome_comercial, tipo_embalagem, quantidade, preco_unitario, cgc)
  values ('000001','A','V',1,54.56,'ABCD');
insert into produto (numero, nome_comercial, tipo_embalagem, quantidade, preco_unitario, cgc)
  values ('000004','B','V',30,20.0,'EFGH');
insert into medicamento (numero, tarja, formula) values ('000004','TB','P');

-- casos de falha
insert into produto (numero, nome_comercial, tipo_embalagem, quantidade, preco_unitario, cgc)
  values ('000030','B','V',30,20.0,'EGFH');       -- FK: fabricante EGFH não existe
insert into medicamento (numero, tarja, formula)
  values ('000055','TB','P');                      -- FK: produto 000055 não existe
```

Os dois falham com `violates foreign key constraint`. O primeiro tem o CGC digitado errado (EGFH em vez de EFGH); o segundo tenta criar um medicamento cujo produto não existe, o que prova que a especialização foi modelada com FK.

### 5.3 Carga e evoluções

A carga mínima segue a mesma ordem da criação (pai antes de filho). Depois vêm as quatro evoluções do enunciado:

```sql
-- (a) cidade do cliente com default 'Juiz de Fora'
ALTER TABLE venda ALTER COLUMN cidade_cliente SET DEFAULT 'Juiz de Fora';
insert into venda (data, numero_nota, nome_cliente)
  values ('2026-01-20','0004','Victor Stroele');   -- cidade_cliente fica 'Juiz de Fora'

-- (b) CPF obrigatório numa tabela que já tem dados
ALTER TABLE venda ADD COLUMN cpf varchar(50);
UPDATE venda SET cpf = '00000000000' WHERE cpf IS NULL;
ALTER TABLE venda ALTER COLUMN cpf SET NOT NULL;

-- (c) receita não pode ter data anterior a hoje menos 6 meses
ALTER TABLE receita_medica ADD CONSTRAINT ck_receita_data
  CHECK (data >= current_date - interval '6 months');

-- (d) nome comercial único
ALTER TABLE produto ADD CONSTRAINT un_produto_nome UNIQUE (nome_comercial);
```

O que o teste mostrou: em (a) o INSERT sem a cidade grava 'Juiz de Fora'. Em (b) o `ADD COLUMN ... NOT NULL` direto dá `contains null values`; o caminho em três passos funciona. Em (c), se já houver receita antiga na carga, o ALTER falha (`is violated by some row`): apague/corrija a linha antiga ou use `NOT VALID`; depois, inserir uma receita com data de 400 dias atrás é rejeitado e uma de 30 dias atrás entra. Em (d), o primeiro INSERT do nome 'AAAA' entra e o segundo falha com `duplicate key value violates unique constraint`.

**Formato de data:** `'20/01/2026'` só funciona se o `datestyle` do servidor aceitar dia/mês/ano (o laboratório está configurado assim). O formato ISO `'2026-01-20'` funciona em qualquer configuração e é o que recomendo escrever.

### Exercício 5.1

Sem olhar acima: liste uma ordem válida de criação das 8 tabelas e explique por que `medicamento_receita_venda` vem por último.

**Resposta:** fabricante, produto, medicamento, perfumaria, venda, receita\_medica, perfumaria\_venda, medicamento\_receita\_venda (venda e receita\_medica podem vir em qualquer lugar antes das associativas, e produto precisa vir depois de fabricante). `medicamento_receita_venda` tem três chaves estrangeiras (medicamento, venda, receita\_medica); as três tabelas referenciadas precisam existir antes.

### Exercício 5.2

Você executa `ALTER TABLE venda ADD COLUMN cpf varchar(50) NOT NULL;` com três vendas já cadastradas. O que acontece e como resolver sem apagar as vendas?

**Resposta:** o comando é recusado, pois as linhas existentes ficariam com CPF nulo numa coluna obrigatória. Solução: adicionar a coluna sem NOT NULL, preencher com UPDATE e só então aplicar `SET NOT NULL`; ou usar `ADD COLUMN cpf varchar(50) NOT NULL DEFAULT '00000000000'`.

## 6. INSERT, UPDATE e DELETE

Os três comandos que mudam os dados: INSERT cria linhas, UPDATE altera linhas existentes e DELETE remove linhas. A estrutura da tabela nunca é afetada por eles. Nos exemplos de INSERT e UPDATE uso a tabela do slide:

```sql
create table empregado (
  registro            serial        not null,
  nome_completo       varchar(100)  not null,
  cpf                 varchar(11)   not null,
  rg                  varchar(15)   not null,
  habilitacao         varchar(20),
  endereco            varchar(100),
  salario             numeric(10,2) not null,
  codigo_gerente      integer       not null,
  codigo_departamento integer       not null
);
```

### 6.1 INSERT

```sql
INSERT INTO tabela [(coluna1, coluna2, ...)]
  VALUES (valor1, valor2, ...);
```

Se você **não** lista as colunas, o banco assume a ordem em que a tabela foi criada, e você precisa passar um valor para **cada** coluna. Se lista as colunas, os valores seguem a ordem que você escreveu, e as colunas omitidas recebem o DEFAULT (ou NULL, se não houver default).

As perguntas "está correto?" dos slides, com a resposta:

```sql
-- (1) CORRETO: sem lista de colunas, 9 valores para as 9 colunas (inclui o registro)
INSERT INTO empregado VALUES (1, 'Victor Stroele', '05126056611', 'M9293236',
  'sdfsdfdsf', 'Ladeira Alexandre Leonel, 1001', 500, 2, 1);

-- (2) ERRADO: sem lista de colunas e com 8 valores. O banco entende a ordem da criação,
--     então 'Victor Stroele' tentaria entrar em registro (integer) e faltaria 1 valor
INSERT INTO empregado VALUES ('Victor Stroele', '05126056611', 'M9293236',
  'sdfsdfdsf', 'Ladeira Alexandre Leonel, 1001', 500, 2, 1);

-- (3) CORRETO: lista de colunas sem o registro (serial gera o número sozinho)
INSERT INTO empregado (nome_completo, cpf, rg, habilitacao, endereco,
                       salario, codigo_gerente, codigo_departamento)
VALUES ('Victor Stroele', '05126056611', 'M9293236', 'sdfsdfdsf',
        'Ladeira Alexandre Leonel, 1001', 500, 2, 1);

-- (4) CORRETO: sem habilitacao (aceita NULL, não tem default)
INSERT INTO empregado (nome_completo, cpf, rg, endereco,
                       salario, codigo_gerente, codigo_departamento)
VALUES ('Ana Souza', '11111111111', 'MG1111', 'Rua A, 10', 800, 1, 1);

-- (5) ERRADO: sem nome_completo (NOT NULL e sem default)
INSERT INTO empregado (cpf, rg, endereco, salario, codigo_gerente, codigo_departamento)
VALUES ('05126056611', 'M9293236', 'Ladeira Alexandre Leonel, 1001', 500, 2, 1);
```

Regra de ouro: ao omitir uma coluna, o SGBD usa o DEFAULT, se houver, ou tenta NULL; se a coluna é NOT NULL e não tem default, o comando falha. **Boa prática: sempre liste as colunas**, pois o INSERT continua válido se a tabela ganhar uma coluna depois.

**Várias linhas de uma vez** (PostgreSQL) e **INSERT a partir de um SELECT**:

```sql
INSERT INTO empregado (nome_completo, cpf, rg, salario, codigo_gerente, codigo_departamento)
VALUES ('Bia',  '22222222222', 'MG2', 1000, 1, 1),
       ('Caio', '33333333333', 'MG3', 1500, 1, 2),
       ('Dani', '44444444444', 'MG4', 2000, 2, 2);

INSERT INTO empregado (nome_completo, cpf, rg, habilitacao, endereco,
                       salario, codigo_gerente, codigo_departamento)
SELECT nome_completo, cpf, rg, habilitacao, endereco,
       salario, codigo_gerente, codigo_departamento
  FROM ex_empregado
 WHERE nome_completo = 'Foi mas voltou.';
```

No INSERT ... SELECT a lista de colunas do SELECT precisa casar, em número e tipo, com a lista do INSERT.

**Armadilha do `serial`:** se você insere um valor explícito na coluna serial (como o `1` acima), a sequência não avança. O próximo INSERT sem o campo tenta gerar o número 1 e dá `duplicate key value violates unique constraint`. Deixe o banco gerar.

### 6.2 UPDATE

```sql
UPDATE tabela [alias]
   SET coluna = expressão [, coluna2 = expressão2 ...]
  [FROM outras_tabelas]
 [WHERE condição];
```

Só as colunas listadas no SET são alteradas e só as linhas que satisfazem o WHERE. A expressão pode ser uma constante, o resultado de uma função com tipo compatível, o valor de outra tabela ou o próprio campo numa conta.

```sql
-- aumento de 10% só para quem tem gerente definido
UPDATE empregado SET salario = salario * 1.1 WHERE codigo_gerente IS NOT NULL;

-- sem WHERE: TODAS as linhas da tabela são alteradas
UPDATE empregado SET salario = salario * 1.1;

-- várias colunas a partir de uma subconsulta
UPDATE empregado
   SET (codigo_gerente, codigo_departamento) =
       (SELECT codigo_gerente, codigo_departamento
          FROM empregado WHERE nome_completo = 'Dani')
 WHERE nome_completo = 'Bia';
```

O slide pergunta: **o que o comando abaixo realiza?**

```sql
update empregado empl
   set salario = emp2.salario
  from empregado emp2
 where empl.nome_completo = 'João'
   and emp2.nome_completo = 'Zé';
```

**Resposta:** atualiza o salário do empregado João para o mesmo valor do salário do Zé. A tabela empregado aparece duas vezes (apelidos `empl` e `emp2`), uma como alvo do UPDATE e outra como fonte do valor.

**Cuidado com o WHERE:** esquecer a condição altera a tabela inteira e você só percebe depois. Dentro de uma transação (`BEGIN; ... ROLLBACK;`) dá para conferir antes de efetivar. Observe também que, no SET, a coluna vai sem o apelido (`set salario = ...`), e o apelido só aparece nas expressões e no WHERE.

### 6.3 DELETE

```sql
DELETE FROM tabela [WHERE condição];

DELETE FROM depto WHERE local_depto = 'Juiz de Fora';  -- as linhas que satisfazem
DELETE FROM depto;                                      -- TODAS as linhas
```

DELETE não confunde com DROP: o DELETE remove dados e **mantém a tabela**; o DROP TABLE destrói a tabela com os dados. Se a linha apagada é referenciada por uma chave estrangeira, o resultado depende da regra da FK (erro no padrão, ou CASCADE/SET NULL se foi definido; seção 4.3).

### 6.4 Banco de exercícios das seções 6 a 10

Use as tabelas da seção 5.1 (com `cidade_cliente varchar(50) DEFAULT 'Juiz de Fora'` em venda) e esta carga. Ela foi desenhada para dar respostas interessantes: Boticario não tem produto, Vitamina C não tem fabricante, Termometro e Vitamina C nunca foram vendidos, e a Dipirona foi vendida sem receita.

```sql
INSERT INTO fabricante VALUES
 ('ABCD','Neo Quimica','Rua A'), ('EFGH','EMS','Rua B'),
 ('IJKL','Natura','Rua C'),      ('MNOP','Boticario','Rua D');

INSERT INTO produto VALUES      -- numero, nome, embalagem, qtd, preco, cgc
 ('000001','Dipirona',     'C', 50,  12.50, 'ABCD'),
 ('000002','Amoxicilina',  'C', 20,  35.00, 'ABCD'),
 ('000003','Rivotril',     'V', 10,  28.00, 'EFGH'),
 ('000004','Perfume Rosa', 'F',  5, 120.00, 'IJKL'),
 ('000005','Perfume Lua',  'F',  8,  95.00, 'IJKL'),
 ('000006','Hidratante',   'T', 30,  22.00, 'IJKL'),
 ('000007','Termometro',   'U', 15,  18.00, 'EFGH'),
 ('000008','Vitamina C',   'C', 40,  15.00, NULL);

INSERT INTO medicamento VALUES   -- numero, tarja, formula
 ('000001','SM','Dipirona sodica'), ('000002','TV','Amoxicilina'),
 ('000003','TP','Clonazepam'),      ('000008','SM','Acido ascorbico');
INSERT INTO perfumaria VALUES ('000004','Feminino'),('000005','Masculino'),('000006','Corporal');

INSERT INTO venda VALUES
 ('0001','2013-03-10','Ana','Juiz de Fora'),
 ('0002','2013-07-22','Bruno','Rio de Janeiro'),
 ('0003','2014-01-15','Carla','Juiz de Fora'),
 ('0004','2013-11-05','Diego','Belo Horizonte');
INSERT INTO receita_medica VALUES
 ('CRM1','001','2013-03-09','Dr. Silva'), ('CRM2','002','2014-01-14','Dra. Souza');

INSERT INTO perfumaria_venda VALUES    -- perfume, nota, qtd, imposto
 ('000004','0001',2,24.00), ('000005','0002',1,0), ('000006','0004',3,6.60);
INSERT INTO medicamento_receita_venda VALUES  -- medicamento, nota, crm, receita, qtd, imposto
 ('000003','0001','CRM1','001',1,2.80),
 ('000002','0003','CRM2','002',1,0),
 ('000001','0002',NULL,NULL,2,1.25);
```

### Exercício 6.1 (INSERT)

Cadastre o fabricante `QRST` (Medley, Rua E), o produto `000009` (Ibuprofeno, embalagem C, 25 unidades, R$ 9,90) desse fabricante e registre-o como medicamento de tarja `SM`. Depois explique por que falham: um produto com `cgc = 'ZZZZ'` e um produto sem `nome_comercial`.

**Resposta:**

```sql
INSERT INTO fabricante (cgc, nome, endereco) VALUES ('QRST','Medley','Rua E');
INSERT INTO produto (numero, nome_comercial, tipo_embalagem, quantidade, preco_unitario, cgc)
  VALUES ('000009','Ibuprofeno','C',25,9.90,'QRST');
INSERT INTO medicamento (numero, tarja, formula) VALUES ('000009','SM','Ibuprofeno 400mg');
```

A ordem é fabricante, produto e medicamento (pai antes de filho). O produto com `'ZZZZ'` viola a FK para fabricante (o fabricante não existe); o produto sem nome viola o NOT NULL de `nome_comercial`.

### Exercício 6.2 (INSERT com várias linhas e DEFAULT)

Insira, num só comando, as vendas `0005` (2014-02-01, Elisa) e `0006` (2014-02-02, Fábio) sem informar a cidade. Qual cidade ficará gravada?

**Resposta:**

```sql
INSERT INTO venda (numero_nota, data, nome_cliente)
VALUES ('0005','2014-02-01','Elisa'), ('0006','2014-02-02','Fábio');
```

As duas ficam com `cidade_cliente = 'Juiz de Fora'`, o DEFAULT da coluna.

### Exercício 6.3 (INSERT ... SELECT)

Crie a tabela `produto_caro(numero, nome_comercial, preco_unitario)` e copie para ela os produtos com preço maior que 50.

**Resposta:**

```sql
CREATE TABLE produto_caro (
  numero varchar(50), nome_comercial varchar(50), preco_unitario numeric(10,2)
);
INSERT INTO produto_caro (numero, nome_comercial, preco_unitario)
SELECT numero, nome_comercial, preco_unitario FROM produto WHERE preco_unitario > 50;
```

Resultado: Perfume Rosa (120,00) e Perfume Lua (95,00).

### Exercício 6.4 (UPDATE)

(a) Aumente em 10% o preço de todos os produtos que são perfumaria. (b) Na venda `0001`, troque o cliente para 'Ana Paula' e a cidade para 'Rio de Janeiro'. (c) Reduza o estoque (`quantidade`) do produto vendido na nota `0001` pela quantidade vendida na `perfumaria_venda`.

**Resposta:**

```sql
-- (a)
UPDATE produto SET preco_unitario = preco_unitario * 1.10
 WHERE numero IN (SELECT numero FROM perfumaria);

-- (b)
UPDATE venda SET nome_cliente = 'Ana Paula', cidade_cliente = 'Rio de Janeiro'
 WHERE numero_nota = '0001';

-- (c) UPDATE com dados de outra tabela
UPDATE produto p
   SET quantidade = p.quantidade - pv.quantidade
  FROM perfumaria_venda pv
 WHERE pv.numero_perfume = p.numero
   AND pv.numero_nota = '0001';
```

Em (a) 3 linhas mudam (Perfume Rosa vai para 132,00, Perfume Lua para 104,50, Hidratante para 24,20). Em (c) o Perfume Rosa passa de 5 para 3 unidades.

### Exercício 6.5 (DELETE e chave estrangeira)

Apague a venda `0004`. O que acontece e qual é a ordem correta?

**Resposta:** `DELETE FROM venda WHERE numero_nota = '0004';` dá erro, porque `perfumaria_venda` ainda referencia a nota (`violates foreign key constraint fk_pv_venda`). A ordem correta apaga primeiro o filho:

```sql
DELETE FROM perfumaria_venda WHERE numero_nota = '0004';
DELETE FROM venda WHERE numero_nota = '0004';
```

### Exercício 6.6 (DELETE com subconsulta)

Apague os produtos que não são nem medicamento nem perfumaria.

**Resposta:**

```sql
DELETE FROM produto p
 WHERE NOT EXISTS (SELECT 1 FROM perfumaria  x WHERE x.numero = p.numero)
   AND NOT EXISTS (SELECT 1 FROM medicamento x WHERE x.numero = p.numero);
```

Somente o Termometro (000007) é apagado.

**Antes de seguir:** os exercícios 6.4 a 6.6 alteram os dados. Para as seções 7 a 10, recrie o banco (DROP SCHEMA ... CASCADE, CREATE das tabelas e a carga acima), pois os resultados mostrados partem da carga original.

## 7. SELECT: projetar, filtrar e ordenar

Toda consulta é montada com três cláusulas: SELECT (quais colunas, a projeção da álgebra relacional), FROM (de quais tabelas) e WHERE (quais linhas, a seleção da álgebra). SELECT e FROM são obrigatórios; o WHERE é opcional.

```sql
SELECT   colunas
FROM     tabelas
[WHERE    condições]
[GROUP BY colunas]
[HAVING   condições sobre grupos]
[ORDER BY colunas [ASC | DESC]];
```

O banco avalia nesta ordem: FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY. Isso explica por que o WHERE não enxerga agregações (seção 9) e por que o ORDER BY pode usar o alias do SELECT.

### 7.1 Colunas, DISTINCT e alias

```sql
SELECT matricula, nome_completo FROM empregado;      -- colunas específicas
SELECT * FROM empregado;                              -- todas as colunas
SELECT empregado.*, departamento.descricao
  FROM empregado, departamento;                       -- todas de uma tabela + uma de outra

SELECT DISTINCT nome FROM empregado;                  -- elimina linhas repetidas

SELECT emp.nome AS nome_empregado, dep.nome AS nome_departamento
  FROM empregado emp, departamento dep                -- alias de tabela: emp, dep
 WHERE emp.codigo_departamento = dep.codigo;
```

O SELECT **não** elimina duplicatas sozinho (a projeção da álgebra elimina, o SELECT não); por isso o DISTINCT existe. Texto fica entre aspas simples (`'Juiz de Fora'`).

### 7.2 Operadores do WHERE

| Operador | Uso |
| --- | --- |
| `=`, `<>`, `<`, `>`, `<=`, `>=` | Comparação (diferente é `<>`) |
| `AND`, `OR`, `NOT` | Combina condições (AND tem precedência sobre OR; use parênteses) |
| `IS NULL`, `IS NOT NULL` | Testa nulo. `= NULL` **nunca** é verdadeiro |
| `IN (a, b, c)` | Valor está na lista (ou no resultado de uma subconsulta) |
| `BETWEEN a AND b` | Intervalo, com os dois extremos incluídos |
| `LIKE 'M%'` | Padrão de texto: `%` = qualquer sequência, `_` = um caractere |

Texto é sensível a maiúsculas: `cidade = 'Juiz de Fora'` não encontra 'JUIZ DE FORA'. Use `UPPER(cidade) = 'JUIZ DE FORA'` ou, no PostgreSQL, `ILIKE`.

### 7.3 ORDER BY

```sql
SELECT codigo, nome, idade FROM empregado ORDER BY idade ASC;        -- ASC é o padrão
SELECT codigo, nome, idade FROM empregado ORDER BY idade, nome ASC;  -- desempate pelo nome
SELECT nome FROM empregado ORDER BY nome DESC;
```

### 7.4 Exemplos dos slides, com a tabela EMPREGADO

```sql
CREATE TABLE departamento (codigo integer PRIMARY KEY, nome varchar(100) NOT NULL);
CREATE TABLE empregado (
  codigo serial PRIMARY KEY, nome varchar(100) NOT NULL, idade integer NOT NULL,
  habilitacao varchar(20), cidade varchar(30) DEFAULT 'Juiz de Fora' NOT NULL,
  salario numeric(10,2) NOT NULL, sexo char(1),
  codigo_departamento integer NOT NULL REFERENCES departamento(codigo)
);
INSERT INTO departamento VALUES (1,'Departamento Financeiro'),(2,'Departamento de Recursos Humanos'),
  (3,'Departamento Pessoal'),(4,'Departamento de Qualidade'),(5,'Departamento de Producao');
INSERT INTO empregado (nome,idade,habilitacao,cidade,salario,sexo,codigo_departamento) VALUES
 ('Jose dos Santos',45,'54451231214','Matias Barbosa',1200,'M',1),
 ('Maria Jose Loures',34,NULL,'Juiz de Fora',950,'F',2),
 ('Rafael Moreira',21,NULL,'Santos Dumont',1150,'M',5),
 ('Marina de Jesus',46,'87821213285','Juiz de Fora',650,'F',4),
 ('Luiz Carlos Mendes',39,NULL,'Torreoes',650,'M',3),
 ('Marcos Andre Menezes',28,'89742156687','Juiz de Fora',1800,'M',3);
```

| Pergunta | Consulta | Resultado |
| --- | --- | --- |
| 1) Funcionários de Juiz de Fora | `SELECT nome FROM empregado WHERE cidade = 'Juiz de Fora';` | Maria Jose Loures, Marina de Jesus, Marcos Andre Menezes |
| 2) Com carteira de motorista | `... WHERE habilitacao IS NOT NULL;` | Jose dos Santos, Marina de Jesus, Marcos Andre Menezes |
| 3) Do sexo feminino | `... WHERE sexo = 'F';` | Maria Jose Loures, Marina de Jesus |
| 4) Nome começando com M | `... WHERE nome LIKE 'M%';` | Maria Jose Loures, Marina de Jesus, Marcos Andre Menezes |
| 5) Idade superior a 40 | `... WHERE idade > 40;` | Jose dos Santos, Marina de Jesus |
| 6) Juiz de Fora e masculino | `... WHERE cidade = 'Juiz de Fora' AND sexo = 'M';` | Marcos Andre Menezes |
| 7) Com habilitação e feminino | `... WHERE habilitacao IS NOT NULL AND sexo = 'F';` | Marina de Jesus |
| 8) Ganha mais de 750 e tem mais de 30 anos | `... WHERE salario > 750 AND idade > 30;` | Jose dos Santos, Maria Jose Loures |
| 9) Masculino OU nome com J | `... WHERE sexo = 'M' OR nome LIKE 'J%';` | Jose dos Santos, Rafael Moreira, Luiz Carlos Mendes, Marcos Andre Menezes |

(Nos resultados, escrevi os nomes sem acento para não depender da codificação do seu servidor.)

### Exercícios 7.1 a 7.6 (banco de exercícios da farmácia, seção 6.4)

1. Liste número, nome e preço dos produtos com preço maior que 20, do mais caro para o mais barato.
2. Liste os nomes dos produtos que começam com 'P'.
3. Liste nome e preço dos produtos com preço entre 15 e 30, do mais barato para o mais caro.
4. Liste nome e embalagem dos produtos embalados em 'C' ou 'V'.
5. Liste os produtos que não têm fabricante cadastrado.
6. Quais tipos de embalagem existem (sem repetição)?

**Respostas:**

```sql
-- 1) Perfume Rosa 120, Perfume Lua 95, Amoxicilina 35, Rivotril 28, Hidratante 22
SELECT numero, nome_comercial, preco_unitario
  FROM produto WHERE preco_unitario > 20 ORDER BY preco_unitario DESC;

-- 2) Perfume Rosa, Perfume Lua
SELECT nome_comercial FROM produto WHERE nome_comercial LIKE 'P%';

-- 3) Vitamina C 15, Termometro 18, Hidratante 22, Rivotril 28
SELECT nome_comercial, preco_unitario FROM produto
 WHERE preco_unitario BETWEEN 15 AND 30 ORDER BY preco_unitario;

-- 4) Amoxicilina, Dipirona, Rivotril, Vitamina C
SELECT nome_comercial, tipo_embalagem FROM produto
 WHERE tipo_embalagem IN ('C','V') ORDER BY nome_comercial;

-- 5) Vitamina C  (note: IS NULL, e não = NULL)
SELECT nome_comercial FROM produto WHERE cgc IS NULL;

-- 6) C, F, T, U, V
SELECT DISTINCT tipo_embalagem FROM produto ORDER BY tipo_embalagem;
```

## 8. JOIN: consultar mais de uma tabela

Quando a informação pedida está espalhada em mais de uma tabela (o nome do funcionário e o nome do departamento dele, por exemplo), você junta as tabelas comparando a chave estrangeira com a chave primária correspondente. A pergunta que decide o tipo de JOIN é: **"e as linhas que não têm par, entram ou não?"**

| Tipo | Traz | Linhas sem par |
| --- | --- | --- |
| `INNER JOIN` | Só as linhas que casam nas duas tabelas | Somem |
| `LEFT JOIN` | Tudo da tabela da esquerda, com os dados da direita quando casam | A esquerda entra, com NULL nas colunas da direita |
| `RIGHT JOIN` | Tudo da tabela da direita (o inverso do LEFT) | A direita entra, com NULL nas colunas da esquerda |
| `FULL OUTER JOIN` | Tudo das duas tabelas | Entram dos dois lados, com NULL onde não há par |

### 8.1 INNER JOIN, nas duas sintaxes

```sql
-- sintaxe explícita (preferida): a condição de ligação fica no ON
SELECT f.cgc, f.nome, p.nome_comercial, p.preco_unitario
  FROM fabricante f
 INNER JOIN produto p ON (f.cgc = p.cgc);

-- sintaxe implícita (a das respostas de alguns slides): ligação no WHERE
SELECT dep.nome
  FROM empregado emp, departamento dep
 WHERE emp.codigo_departamento = dep.codigo
   AND emp.salario > 1000;
```

As duas formas dão o mesmo resultado no INNER JOIN. Esquecer a condição de ligação gera um produto cartesiano (cada linha de uma tabela com todas da outra), um erro clássico. Com mais de duas tabelas, encadeie: `A JOIN B ON ... JOIN C ON ...`.

Perguntas do slide com a tabela da seção 7.4:

```sql
-- Nomes dos departamentos com empregados que ganham mais de 1000
--   Departamento Financeiro, Departamento Pessoal, Departamento de Producao
SELECT DISTINCT dep.nome
  FROM empregado emp INNER JOIN departamento dep ON emp.codigo_departamento = dep.codigo
 WHERE emp.salario > 1000;

-- Nome do funcionário e do departamento onde trabalha (6 linhas)
SELECT emp.nome, dep.nome
  FROM empregado emp INNER JOIN departamento dep ON emp.codigo_departamento = dep.codigo;
```

O DISTINCT só é necessário quando a junção pode repetir o mesmo valor (dois empregados ricos do mesmo departamento apareceriam duas vezes).

### 8.2 O banco fornecedor-peça (consultas Q1 a Q7 dos slides)

```sql
CREATE TABLE fornecedor (num_forn varchar(5) PRIMARY KEY, fnome varchar(20), status int, cidade varchar(20));
CREATE TABLE peca (num_peca varchar(5) PRIMARY KEY, pnome varchar(20), cor varchar(20), peso int, cidade varchar(20));
CREATE TABLE fornecimento (
  num_forn varchar(5) REFERENCES fornecedor, num_peca varchar(5) REFERENCES peca,
  quant int, PRIMARY KEY (num_forn, num_peca));

INSERT INTO fornecedor VALUES ('F1','Smith',20,'Londres'),('F2','Junot',10,'Paris'),
  ('F3','Blaise',30,'Paris'),('F4','Clark',20,'Londres'),('F5','Greco',30,'Atenas');
INSERT INTO peca VALUES ('P1','Parafuso','vermelho',12,'Londres'),('P2','Pino','verde',17,'Paris'),
  ('P3','Porca','azul',17,'Roma'),('P4','Eixo','vermelho',14,'Londres'),
  ('P5','Parafuso','azul',12,'Paris'),('P6','Porca','vermelho',19,'Londres');
INSERT INTO fornecimento VALUES ('F1','P1',300),('F1','P2',200),('F1','P3',400),('F1','P4',200),
  ('F1','P5',100),('F1','P6',100),('F2','P1',300),('F2','P2',400),('F3','P2',200),
  ('F4','P2',200),('F4','P4',300),('F4','P5',400);
```

| Pergunta | SQL | Resultado |
| --- | --- | --- |
| Q1. Fornecedores de Londres | `SELECT * FROM fornecedor WHERE cidade = 'Londres';` | F1 Smith, F4 Clark |
| Q2. Nomes dos fornecedores de Londres | `SELECT fnome FROM fornecedor WHERE cidade = 'Londres';` | Smith, Clark |
| Q3. Nomes de quem fornece a peça P2 | `SELECT f.fnome FROM fornecedor f INNER JOIN fornecimento fp ON (f.num_forn = fp.num_forn) WHERE fp.num_peca = 'P2';` | Smith, Junot, Blaise, Clark |
| Q6. Nomes de quem NÃO fornece P2 | `SELECT fnome FROM fornecedor WHERE num_forn NOT IN (SELECT num_forn FROM fornecimento WHERE num_peca = 'P2');` | Greco |

**Q4. Nomes dos fornecedores que fornecem ao menos uma peça vermelha** (três tabelas):

```sql
SELECT DISTINCT f.fnome
  FROM fornecedor f
 INNER JOIN fornecimento fp ON (f.num_forn = fp.num_forn)
 INNER JOIN peca p          ON (fp.num_peca = p.num_peca)
 WHERE p.cor = 'vermelho';
-- Smith, Junot, Clark.  Sem DISTINCT, Smith aparece 3 vezes (P1, P4 e P6 são vermelhas).
```

**Q7. Pares de fornecedores na mesma cidade** (autojunção: a mesma tabela duas vezes, com apelidos diferentes):

```sql
SELECT a1.num_forn, a2.num_forn
  FROM fornecedor a1
 INNER JOIN fornecedor a2 ON (a1.cidade = a2.cidade)
 WHERE a1.num_forn < a2.num_forn;
-- (F1, F4) e (F2, F3)
```

Com `<>` no lugar de `<` o resultado traria também (F4, F1) e (F3, F2); o `<` deixa cada par uma vez só. Sem a comparação, cada fornecedor casaria consigo mesmo.

### 8.3 LEFT, RIGHT e FULL OUTER JOIN

```sql
-- LEFT: todos os fabricantes, com o produto quando houver (Boticario aparece com NULL)
SELECT f.cgc, f.nome, p.nome_comercial, p.preco_unitario
  FROM fabricante f LEFT JOIN produto p ON (f.cgc = p.cgc);

-- Padrão "quem não tem": fabricantes SEM produto (anti-junção)
SELECT f.cgc, f.nome
  FROM fabricante f LEFT JOIN produto p ON (f.cgc = p.cgc)
 WHERE p.cgc IS NULL;

-- RIGHT: todos os produtos, com o fabricante quando houver (Vitamina C fica sem fabricante)
SELECT f.cgc, f.nome, p.nome_comercial, p.preco_unitario
  FROM fabricante f RIGHT JOIN produto p ON (f.cgc = p.cgc);

-- FULL: tudo dos dois lados
SELECT f.cgc, f.nome, p.nome_comercial
  FROM fabricante f FULL OUTER JOIN produto p ON (f.cgc = p.cgc);

-- FULL sem par nenhum dos lados: fabricantes sem produto E produtos sem fabricante
SELECT f.cgc, f.nome, p.nome_comercial
  FROM fabricante f FULL OUTER JOIN produto p ON (f.cgc = p.cgc)
 WHERE p.cgc IS NULL OR f.cgc IS NULL;
```

O padrão `LEFT JOIN ... WHERE coluna_da_direita IS NULL` responde "quais não têm" e aparece muito. O `IS NULL` deve testar a **chave** da tabela da direita, que só é nula quando não houve par.

**Armadilha: condição no ON versus no WHERE em junção externa.** Para "todos os medicamentos e, quando vendidos em 2013, o número da nota", o filtro do ano deve ir no `ON` da última junção:

```sql
SELECT m.numero, p.nome_comercial, v.numero_nota, v.data
  FROM medicamento m
 INNER JOIN produto p ON (p.numero = m.numero)
  LEFT JOIN medicamento_receita_venda mrv ON (mrv.numero_medicamento = m.numero)
  LEFT JOIN venda v ON (v.numero_nota = mrv.numero_nota AND EXTRACT(YEAR FROM v.data) = 2013);
```

Resultado: Dipirona (nota 0002) e Rivotril (nota 0001) com a nota; Amoxicilina (vendida em 2014) e Vitamina C (nunca vendida) aparecem com nota nula, e são os quatro medicamentos. Se você movesse `EXTRACT(YEAR ...) = 2013` para o WHERE, as linhas com `v.data` nula seriam descartadas e a consulta devolveria só 2 medicamentos, perdendo o "TODOS". O WHERE filtra depois da junção; o ON decide quem casa.

### Exercícios 8.1 a 8.8 (banco da farmácia)

1. Liste os fabricantes e os produtos pelos quais são responsáveis (só quem tem produto).
2. Liste todos os fabricantes e, quando houver, o produto.
3. Liste os fabricantes que não são responsáveis por nenhum produto.
4. Liste todos os produtos e, quando houver, o fabricante.
5. Quais são os fabricantes e produtos que não estão relacionados entre si?
6. Selecione CRM, nome do médico, número da receita, número e nome do medicamento receitado (apenas INNER JOIN).
7. Selecione número, nome e imposto de TODOS os medicamentos e aponte os que têm imposto maior que zero (LEFT JOIN).
8. Liste o nome do fabricante e do produto para produtos com preço maior que 30, usando a sintaxe implícita (vírgula no FROM).

**Respostas:**

```sql
-- 1) 7 linhas: Neo Quimica (Dipirona, Amoxicilina), EMS (Rivotril, Termometro),
--    Natura (Perfume Rosa, Perfume Lua, Hidratante)
SELECT f.cgc, f.nome, p.nome_comercial, p.preco_unitario
  FROM fabricante f INNER JOIN produto p ON (f.cgc = p.cgc);

-- 2) as 7 linhas anteriores + Boticario com produto nulo (8 linhas)
SELECT f.cgc, f.nome, p.nome_comercial
  FROM fabricante f LEFT JOIN produto p ON (f.cgc = p.cgc);

-- 3) Boticario
SELECT f.cgc, f.nome
  FROM fabricante f LEFT JOIN produto p ON (f.cgc = p.cgc) WHERE p.cgc IS NULL;

-- 4) 8 linhas; Vitamina C com fabricante nulo
SELECT f.nome AS fabricante, p.nome_comercial
  FROM fabricante f RIGHT JOIN produto p ON (f.cgc = p.cgc);

-- 5) Vitamina C (sem fabricante) e Boticario (sem produto)
SELECT f.cgc, f.nome, p.nome_comercial
  FROM fabricante f FULL OUTER JOIN produto p ON (f.cgc = p.cgc)
 WHERE p.cgc IS NULL OR f.cgc IS NULL;

-- 6) CRM1 / Dr. Silva / 001 / 000003 / Rivotril   e   CRM2 / Dra. Souza / 002 / 000002 / Amoxicilina
SELECT r.crm, r.nome_medico, r.numero AS num_receita, m.numero AS num_medicamento, p.nome_comercial
  FROM receita_medica r
 INNER JOIN medicamento_receita_venda mrv ON (mrv.crm = r.crm AND mrv.numero_receita = r.numero)
 INNER JOIN medicamento m ON (m.numero = mrv.numero_medicamento)
 INNER JOIN produto p     ON (p.numero = m.numero);

-- 7) Dipirona 1,25 SIM; Amoxicilina 0,00 NAO; Rivotril 2,80 SIM; Vitamina C nulo NAO
SELECT m.numero, p.nome_comercial, mrv.imposto,
       CASE WHEN mrv.imposto > 0 THEN 'SIM' ELSE 'NAO' END AS imposto_maior_que_zero
  FROM medicamento m
 INNER JOIN produto p ON (p.numero = m.numero)
  LEFT JOIN medicamento_receita_venda mrv ON (mrv.numero_medicamento = m.numero)
 ORDER BY m.numero;

-- 8) Neo Quimica/Amoxicilina, Natura/Perfume Rosa, Natura/Perfume Lua
SELECT f.nome, p.nome_comercial
  FROM fabricante f, produto p
 WHERE f.cgc = p.cgc AND p.preco_unitario > 30;
```

Na questão 6, repare que a chave da receita é composta, então a ligação usa **duas** condições com AND. Na 7, o CASE é uma forma de marcar a linha; o essencial para a prova é o LEFT JOIN, que mantém o medicamento sem venda.

## 9. Agregação, GROUP BY e HAVING

Funções de agregação resumem várias linhas em um valor. GROUP BY divide as linhas em grupos e aplica a função a cada grupo; HAVING filtra os grupos já calculados.

| Função | Retorna |
| --- | --- |
| `COUNT(*)` | Número de linhas (inclui as com campos nulos e as repetidas) |
| `COUNT(coluna)` | Número de linhas com valor **não nulo** na coluna |
| `COUNT(DISTINCT coluna)` | Número de valores distintos (não nulos) |
| `SUM(coluna)`, `AVG(coluna)` | Soma e média (os nulos são ignorados) |
| `MAX(coluna)`, `MIN(coluna)` | Maior e menor valor |

Com a tabela EMPREGADO da seção 7.4:

```sql
SELECT COUNT(*), COUNT(habilitacao), COUNT(DISTINCT cidade) FROM empregado;  -- 6, 3, 4
SELECT MAX(salario), MIN(salario), SUM(salario), AVG(salario) FROM empregado;
--      1800,        650,         6400,        1066.67
```

`COUNT(*)` conta 6 empregados e `COUNT(habilitacao)` só 3, porque três têm habilitação nula. Uma agregação sem GROUP BY devolve **uma única linha**.

### 9.1 GROUP BY

```sql
SELECT colunas, função_grupo(coluna)
  FROM tabela
 [WHERE condição]
 GROUP BY colunas;
```

**Regra que nunca pode ser esquecida:** toda coluna do SELECT que não esteja dentro de uma função de agregação precisa aparecer no GROUP BY. Violar isso gera erro (`column must appear in the GROUP BY clause or be used in an aggregate function`).

```sql
-- quantos empregados, soma e maior salário por departamento
SELECT codigo_departamento, COUNT(*), SUM(salario), MAX(salario)
  FROM empregado GROUP BY codigo_departamento;
-- depto 1: 1 / 1200 / 1200   depto 3: 2 / 2450 / 1800   (os demais têm 1 empregado)

-- ERRADO: nome não está no GROUP BY nem dentro de agregação
SELECT codigo_departamento, nome, AVG(idade) FROM empregado GROUP BY codigo_departamento;
```

Linhas com valor nulo na coluna de agrupamento formam um grupo próprio (no banco de exercícios, o produto sem fabricante cria um grupo com `cgc` nulo).

### 9.2 HAVING versus WHERE

- **WHERE** filtra **linhas** antes de agrupar. Não pode usar função de agregação.
- **HAVING** filtra **grupos** depois de agrupar. É onde se usa `SUM`, `AVG`, `COUNT` como condição.

```sql
-- média de idade por departamento considerando só quem tem mais de 30 anos (WHERE age as linhas)
SELECT codigo_departamento, AVG(idade) FROM empregado
 WHERE idade > 30 GROUP BY codigo_departamento;
-- depto 3 dá 39,0 (só o Luiz entra na média)

-- departamentos cuja média de idade é maior que 30 (HAVING age no grupo)
SELECT codigo_departamento, AVG(idade) FROM empregado
 GROUP BY codigo_departamento HAVING AVG(idade) > 30;
-- depto 3 dá 33,5 (média dos dois empregados)
```

As duas consultas parecem iguais, mas respondem perguntas diferentes: a primeira muda **quais linhas entram na conta**, a segunda muda **quais grupos aparecem**. Você pode usar os dois juntos: WHERE para limpar as linhas e HAVING para filtrar o resultado.

### 9.3 Contar com LEFT JOIN

Para contar "quantos produtos cada fabricante tem, incluindo quem tem zero", use LEFT JOIN e conte uma coluna da tabela da direita:

```sql
SELECT f.nome, COUNT(p.numero) AS qtd_produtos      -- COUNT(p.numero) ignora o NULL do LEFT JOIN
  FROM fabricante f LEFT JOIN produto p ON (p.cgc = f.cgc)
 GROUP BY f.nome;
-- Boticario 0, EMS 2, Natura 3, Neo Quimica 2
```

Com `COUNT(*)` o Boticario sairia com 1, pois a linha única gerada pelo LEFT JOIN seria contada. Essa diferença entre `COUNT(*)` e `COUNT(coluna)` é pegadinha clássica.

### Exercícios 9.1 a 9.9 (banco da farmácia)

1. Em uma só consulta: total de produtos, total de produtos relacionados a algum fabricante e quantidade de fabricantes que fornecem produtos.
2. Máximo, mínimo, média e soma do `preco_unitario` e da `quantidade` da tabela produto.
3. A mesma informação de preço, mas para cada fabricante.
4. O total em preços por tipo de embalagem.
5. Quais embalagens têm total maior que 30?
6. O total vendido (quantidade vendida x preço unitário) de cada perfume.
7. Apenas os perfumes cujo total vendido é maior que 100.
8. Quantas receitas médicas foram emitidas?
9. Quantas vendas com receita existem para cada tarja de medicamento?

**Respostas:**

```sql
-- 1) 8, 7, 3
SELECT COUNT(*) AS total_produtos, COUNT(cgc) AS com_fabricante,
       COUNT(DISTINCT cgc) AS qtd_fabricantes
  FROM produto;

-- 2) preço: 120,00 / 12,50 / 43,19 / 345,50   quantidade: 50 / 5 / 22,25 / 178
SELECT MAX(preco_unitario), MIN(preco_unitario), AVG(preco_unitario), SUM(preco_unitario),
       MAX(quantidade),     MIN(quantidade),     AVG(quantidade),     SUM(quantidade)
  FROM produto;

-- 3) ABCD: 35,00 / 12,50 / 23,75 / 47,50   EFGH: 28,00 / 18,00 / 23,00 / 46,00
--    IJKL: 120,00 / 22,00 / 79,00 / 237,00   (e um grupo cgc nulo: 15,00 em tudo)
SELECT cgc, MAX(preco_unitario), MIN(preco_unitario), AVG(preco_unitario), SUM(preco_unitario)
  FROM produto GROUP BY cgc;

-- 4) C 62,50   F 215,00   T 22,00   U 18,00   V 28,00
SELECT tipo_embalagem, SUM(preco_unitario) AS total FROM produto GROUP BY tipo_embalagem;

-- 5) C 62,50 e F 215,00
SELECT tipo_embalagem, SUM(preco_unitario) AS total
  FROM produto GROUP BY tipo_embalagem HAVING SUM(preco_unitario) > 30;

-- 6) Perfume Rosa 240,00   Perfume Lua 95,00   Hidratante 66,00
SELECT p.numero, p.nome_comercial, SUM(pv.quantidade * p.preco_unitario) AS total_vendido
  FROM perfumaria_venda pv INNER JOIN produto p ON (p.numero = pv.numero_perfume)
 GROUP BY p.numero, p.nome_comercial;

-- 7) só o Perfume Rosa (240,00)
SELECT p.numero, p.nome_comercial, SUM(pv.quantidade * p.preco_unitario) AS total_vendido
  FROM perfumaria_venda pv INNER JOIN produto p ON (p.numero = pv.numero_perfume)
 GROUP BY p.numero, p.nome_comercial
HAVING SUM(pv.quantidade * p.preco_unitario) > 100;

-- 8) 2
SELECT COUNT(*) FROM receita_medica;

-- 9) TP 1 e TV 1 (conta as linhas de venda que têm receita; cada receita aparece uma vez na carga)
SELECT m.tarja, COUNT(*) AS qtd
  FROM medicamento_receita_venda mrv
 INNER JOIN medicamento m ON (m.numero = mrv.numero_medicamento)
 WHERE mrv.crm IS NOT NULL
 GROUP BY m.tarja;
```

Na questão 6 o GROUP BY lista `p.numero` e `p.nome_comercial` porque as duas colunas estão no SELECT sem agregação. Na 7 o HAVING repete a expressão da soma (não se pode usar o alias `total_vendido` no HAVING de forma portável entre SGBDs).

## 10. Subconsultas: IN, NOT IN, EXISTS e divisão

Uma subconsulta é um SELECT dentro de outro. Ela serve para testar se um valor pertence a um conjunto (IN, NOT IN), se um conjunto é vazio (EXISTS, NOT EXISTS) ou para comparar com um valor calculado.

### 10.1 IN e NOT IN (pertinência a conjuntos)

O jeito de pensar do professor: quebre a pergunta em conjuntos. Exemplo: "quais fabricantes não fornecem produtos?" vira (1) os códigos de fabricantes que fornecem algum produto e (2) os fabricantes cujo código não está nesse conjunto.

```sql
-- (1) códigos de fabricantes que fornecem algum produto
SELECT p.cgc FROM produto p WHERE p.cgc IS NOT NULL;

-- (2) fabricantes que não estão nesse conjunto (Boticario)
SELECT * FROM fabricante f
 WHERE f.cgc NOT IN (SELECT p.cgc FROM produto p WHERE p.cgc IS NOT NULL);

-- fabricantes que fornecem algum produto (Neo Quimica, EMS, Natura)
SELECT * FROM fabricante WHERE cgc IN (SELECT cgc FROM produto);
```

**Armadilha do NOT IN com NULL.** Se a subconsulta devolve um NULL, `x NOT IN (...)` nunca é verdadeiro e a consulta devolve **zero linhas**. No banco de exercícios a Vitamina C tem `cgc` nulo: sem o `WHERE p.cgc IS NOT NULL` o NOT IN acima não retornaria nem o Boticario. É por isso que o slide inclui esse filtro. Se estiver em dúvida, prefira NOT EXISTS.

### 10.2 EXISTS e NOT EXISTS (cardinalidade)

`EXISTS (subconsulta)` é verdadeiro quando a subconsulta devolve **pelo menos uma linha**; `NOT EXISTS`, quando devolve nenhuma. O conteúdo do SELECT interno não importa (usa-se `SELECT 1`). Normalmente a subconsulta é **correlacionada**: ela referencia uma coluna da consulta externa.

```sql
-- produtos que nunca foram vendidos (nem como perfume nem como medicamento)
SELECT p.numero, p.nome_comercial
  FROM produto p
 WHERE NOT EXISTS (SELECT 1 FROM perfumaria_venda pv WHERE pv.numero_perfume = p.numero)
   AND NOT EXISTS (SELECT 1 FROM medicamento_receita_venda mrv WHERE mrv.numero_medicamento = p.numero);
-- Termometro e Vitamina C

-- medicamentos vendidos COM receita médica (Amoxicilina, Rivotril)
SELECT p.numero, p.nome_comercial
  FROM medicamento m INNER JOIN produto p ON (p.numero = m.numero)
 WHERE EXISTS (SELECT 1 FROM medicamento_receita_venda mrv
                WHERE mrv.numero_medicamento = m.numero AND mrv.crm IS NOT NULL);

-- medicamentos vendidos SEM receita (Dipirona): troque para mrv.crm IS NULL
```

Três formas de responder "quem não tem", todas equivalentes (a ordem de preferência é NOT EXISTS, LEFT JOIN ... IS NULL, NOT IN):

```sql
WHERE NOT EXISTS (SELECT 1 FROM produto p WHERE p.cgc = f.cgc)
LEFT JOIN produto p ON (p.cgc = f.cgc) WHERE p.cgc IS NULL
WHERE f.cgc NOT IN (SELECT cgc FROM produto WHERE cgc IS NOT NULL)
```

### 10.3 Subconsulta com valor único e subconsulta no FROM

```sql
-- produtos mais caros que a média (Perfume Rosa 120 e Perfume Lua 95; média 43,19)
SELECT nome_comercial, preco_unitario FROM produto
 WHERE preco_unitario > (SELECT AVG(preco_unitario) FROM produto);
```

Quando a subconsulta devolve **uma** linha e **uma** coluna, ela pode ser usada com `=`, `>`, `<`.

### 10.4 Combinando conjuntos: IN e NOT IN juntos

Pergunta do slide: **fabricantes que fornecem produtos, mas nunca venderam perfumes.** Três passos: (1) fabricantes com produto; (2) fabricantes cujos perfumes já foram vendidos; (3) os que estão no primeiro grupo e não no segundo.

```sql
SELECT * FROM fabricante f
 WHERE f.cgc IN (SELECT p.cgc FROM produto p WHERE p.cgc IS NOT NULL)
   AND f.cgc NOT IN (SELECT p.cgc
                       FROM perfumaria_venda pv
                      INNER JOIN perfumaria perf ON (perf.numero = pv.numero_perfume)
                      INNER JOIN produto p       ON (p.numero = perf.numero)
                      WHERE p.cgc IS NOT NULL);
-- Neo Quimica e EMS (a Natura vendeu perfumes)
```

### 10.5 A divisão da álgebra relacional (Q5)

A pergunta "quais fornecedores fornecem **todas** as peças fornecidas por F2?" é uma divisão. SQL não tem divisão; há duas formas de escrevê-la, usando o banco fornecedor-peça da seção 8.2 (F2 fornece P1 e P2).

**Forma 1: dois NOT EXISTS aninhados.** Lê-se: "fornecedor para o qual NÃO EXISTE peça de F2 que ele NÃO forneça".

```sql
SELECT f.num_forn
  FROM fornecedor f
 WHERE NOT EXISTS (
       SELECT * FROM fornecimento f2                     -- peças de F2
        WHERE f2.num_forn = 'F2'
          AND NOT EXISTS (                                -- que f não fornece
              SELECT * FROM fornecimento fp
               WHERE fp.num_forn = f.num_forn
                 AND fp.num_peca = f2.num_peca));
-- F1 e F2.  (F5 não aparece: ele não fornece nada; F3 e F4 não fornecem P1)
```

**Forma 2: IN + COUNT.** Conta quantas das peças de F2 cada fornecedor fornece e compara com o total de peças de F2.

```sql
SELECT fp.num_forn, COUNT(DISTINCT fp.num_peca)
  FROM fornecimento fp
 WHERE fp.num_peca IN (SELECT num_peca FROM fornecimento WHERE num_forn = 'F2')
 GROUP BY fp.num_forn
HAVING COUNT(DISTINCT fp.num_peca) =
       (SELECT COUNT(DISTINCT num_peca) FROM fornecimento WHERE num_forn = 'F2');
-- F1 e F2 (2 peças cada)
```

### Exercícios 10.1 a 10.9 (banco da farmácia)

1. Dados dos fabricantes que fornecem algum produto (IN).
2. Fabricantes que não fornecem nenhum produto (NOT IN, tratando o NULL).
3. Fabricantes que fornecem produtos, mas nunca venderam perfumes.
4. Produtos que nunca foram vendidos.
5. Medicamentos vendidos com receita médica e medicamentos vendidos sem receita.
6. Produtos com preço acima da média.
7. Nomes dos clientes que compraram perfume **e** medicamento (na mesma nota).
8. O total em perfumaria de cada nota, mostrando 0 para notas sem perfume.
9. (Fornecedor-peça) Fornecedores que não fornecem a peça P2, em álgebra e em SQL.

**Respostas:** os itens 1 a 6 estão resolvidos nos exemplos acima (resultados: 1) Neo Quimica, EMS, Natura; 2) Boticario; 3) Neo Quimica, EMS; 4) Termometro, Vitamina C; 5) Amoxicilina e Rivotril com receita, Dipirona sem; 6) Perfume Rosa, Perfume Lua). Os demais:

```sql
-- 7) Ana e Bruno
SELECT v.nome_cliente
  FROM venda v
 WHERE EXISTS (SELECT 1 FROM perfumaria_venda pv WHERE pv.numero_nota = v.numero_nota)
   AND EXISTS (SELECT 1 FROM medicamento_receita_venda m WHERE m.numero_nota = v.numero_nota);

-- 8) 0001: 240,00   0002: 95,00   0003: 0   0004: 66,00
SELECT v.numero_nota, v.nome_cliente,
       COALESCE(SUM(pv.quantidade * p.preco_unitario), 0) AS total_perfumaria
  FROM venda v
  LEFT JOIN perfumaria_venda pv ON (pv.numero_nota = v.numero_nota)
  LEFT JOIN produto p           ON (p.numero = pv.numero_perfume)
 GROUP BY v.numero_nota, v.nome_cliente
 ORDER BY v.numero_nota;

-- 9) Álgebra: Aux1 <- πnum_forn(Fornecedor) - πnum_forn(σnum_peca='P2'(Fornecimento));  πfnome(Aux1 ⋈ Fornecedor)
--    A diferença de conjuntos vira NOT IN. Resultado: Greco
SELECT fnome FROM fornecedor
 WHERE num_forn NOT IN (SELECT num_forn FROM fornecimento WHERE num_peca = 'P2');
```

Na 8, o `COALESCE(x, 0)` troca o nulo por zero, e o LEFT JOIN mantém a nota 0003 (sem perfume) e a nota 0004.

## 11. Funções e stored procedures (PL/pgSQL)

Stored procedures são pequenos trechos de código guardados dentro do SGBD e executados lá. Alguns bancos separam procedure e função; **no PostgreSQL tudo é função**. Usos típicos: alertar sobre estoque baixo, enviar e-mail sobre tarefas atrasadas, ou rodar periodicamente como um job. As triggers (seção 12) só executam funções, então este assunto é pré-requisito.

**Linguagens:** não procedural (SQL), procedurais (PL/pgSQL, parecida com a PL/SQL do Oracle, PL/Tcl, PL/Perl, PL/Python) e externas (C e C++, só para superusuário). Para listar as instaladas: `select * from pg_language;`.

```sql
CREATE [ OR REPLACE ] FUNCTION nome ( tipo [, ...] )
  [ RETURNS tipo_retorno ] AS
'  corpo da função  '
LANGUAGE nome_linguagem;
```

`OR REPLACE` recria a função se ela já existir. Para corpos longos, use o delimitador `$$ ... $$` no lugar das aspas simples (assim você pode usar aspas simples dentro do corpo).

### 11.1 Função em SQL puro

```sql
create function soma(integer, integer) returns integer as
'
   select $1 + $2;
'
language sql;

select soma(1, 2);     -- retorna 3
```

Em linguagem SQL os parâmetros são referenciados por posição (`$1`, `$2`). Uma função pode retornar um valor simples ou **tuplas de uma relação** com `RETURNS setof tabela`; nesse caso ela é consultada como se fosse uma tabela, no FROM:

```sql
create or replace function produtoQuantidadeMaiorTres() returns setof produto as
'
 select * from produto where quantidade > 3;
'
language 'sql';

select numero from produtoQuantidadeMaiorTres();
```

### 11.2 PL/pgSQL: variáveis, parâmetros, IF e exceções

A estrutura de um bloco é `DECLARE` (variáveis) → `BEGIN` (código) → `END`. Para guardar o resultado de um SELECT numa variável use `INTO`.

```sql
-- sem retorno (void) e sem parâmetros
CREATE OR REPLACE FUNCTION verifica() RETURNS void AS $$
DECLARE
  var_qtd integer;                       -- declaração de variável
BEGIN
  SELECT quantidade FROM produto WHERE numero = '000005' INTO var_qtd;
  IF (var_qtd > 50) THEN
    RAISE EXCEPTION 'Excedeu o limite';   -- aborta com erro
  END IF;
END;
$$ LANGUAGE plpgsql;

-- com parâmetro
CREATE OR REPLACE FUNCTION verifica(pNumero varchar) RETURNS void AS $$
DECLARE
  var_qtd integer;
BEGIN
  SELECT quantidade FROM produto WHERE numero = pNumero INTO var_qtd;
  IF (var_qtd > 50) THEN
    RAISE EXCEPTION 'Excedeu o limite: (%)', pNumero;   -- % é substituído pelo valor
  END IF;
END;
$$ LANGUAGE plpgsql;

select verifica('000005');
```

Os slides escrevem `RAISE EXCEPTION ‘Excedeu o limite’` com aspas tipográficas (curvas); no código de verdade é preciso usar aspas simples retas (`'`), senão dá erro de sintaxe. Na prova escrita, escreva sempre as retas.

**Mensagens (`RAISE`).** Níveis: DEBUG, LOG, INFO, NOTICE, WARNING e EXCEPTION. Só EXCEPTION interrompe a execução e desfaz a transação; os demais apenas informam.

```sql
RAISE NOTICE 'Calling cs_create_job(%)', v_job_id;
RAISE EXCEPTION 'TEXT %, %', VAL1, VAL2 USING HINT = 'MENSAGEM PARA O USUARIO';
```

### 11.3 Retornando valor, tabela, e usando laços

```sql
-- criando um tipo e retornando um conjunto dele
CREATE TYPE compfoo AS (f1 int, f2 text);
CREATE FUNCTION getfoo() RETURNS SETOF compfoo AS $$
  SELECT fooid, fooname FROM foo
$$ LANGUAGE SQL;

-- tabela não nomeada, sem precisar criar tipo
CREATE FUNCTION getfoo() RETURNS TABLE(f1 int, f2 text) AS $$
  SELECT fooid, fooname FROM foo
$$ LANGUAGE SQL;
```

Controle de fluxo e laço do PL/pgSQL:

```sql
FOR <var> IN <SELECT ...> LOOP
   IF (CONDICAO) THEN
      ...
   ELSIF (CONDICAO) THEN       -- note: ELSIF, sem o "E" extra
      ...
   ELSE
      ...
   END IF;
END LOOP;
```

### Exercício 11.1

Escreva uma função `preco_com_desconto(preco, percentual)` que devolva o preço já descontado, com 2 casas, e use-a para listar Dipirona e Perfume Rosa com 10% de desconto.

**Resposta:**

```sql
CREATE OR REPLACE FUNCTION preco_com_desconto(preco numeric, percentual numeric)
RETURNS numeric AS $$
  SELECT round(preco * (1 - percentual / 100), 2);
$$ LANGUAGE sql;

SELECT nome_comercial, preco_unitario, preco_com_desconto(preco_unitario, 10)
  FROM produto WHERE numero IN ('000001', '000004');
-- Dipirona 12,50 -> 11,25    Perfume Rosa 120,00 -> 108,00
```

### Exercício 11.2

Escreva `verifica_estoque(pNumero, pMinimo)` que levante uma exceção se o produto não existir, outra se a quantidade em estoque for menor que o mínimo, e só avise (NOTICE) se estiver tudo certo.

**Resposta:**

```sql
CREATE OR REPLACE FUNCTION verifica_estoque(pNumero varchar, pMinimo integer)
RETURNS void AS $$
DECLARE
  var_qtd integer;
BEGIN
  SELECT quantidade INTO var_qtd FROM produto WHERE numero = pNumero;
  IF (var_qtd IS NULL) THEN
    RAISE EXCEPTION 'Produto % nao encontrado', pNumero;
  ELSIF (var_qtd < pMinimo) THEN
    RAISE EXCEPTION 'Estoque baixo: % tem % unidades (minimo %)', pNumero, var_qtd, pMinimo;
  ELSE
    RAISE NOTICE 'Estoque ok: % (% unidades)', pNumero, var_qtd;
  END IF;
END;
$$ LANGUAGE plpgsql;
```

Testando: `select verifica_estoque('000001', 10);` avisa "Estoque ok" (50 unidades); com `'000004'` dá erro por estoque baixo (5 unidades); com `'999999'` dá erro de produto não encontrado.

### Exercício 11.3

Crie (a) uma função que retorne como tabela os produtos de um fabricante e (b) uma função com laço que calcule o valor em estoque (quantidade x preço) dos produtos de um fabricante.

**Resposta:**

```sql
-- (a) select * from produtos_do_fabricante('IJKL');  -> Perfume Rosa, Perfume Lua, Hidratante
CREATE OR REPLACE FUNCTION produtos_do_fabricante(pCgc varchar)
RETURNS TABLE (numero varchar, nome varchar, preco numeric) AS $$
  SELECT p.numero, p.nome_comercial, p.preco_unitario
    FROM produto p WHERE p.cgc = pCgc ORDER BY p.numero;
$$ LANGUAGE sql;

-- (b) select valor_estoque('IJKL');  -> 2020,00     select valor_estoque('ABCD'); -> 1325,00
CREATE OR REPLACE FUNCTION valor_estoque(pCgc varchar) RETURNS numeric AS $$
DECLARE
  r     record;
  total numeric := 0;
BEGIN
  FOR r IN SELECT quantidade, preco_unitario FROM produto WHERE cgc = pCgc LOOP
    total := total + r.quantidade * r.preco_unitario;
  END LOOP;
  RETURN total;
END;
$$ LANGUAGE plpgsql;
```

Na prática, o item (b) também sai com `SELECT SUM(quantidade * preco_unitario) FROM produto WHERE cgc = pCgc`. O laço está ali para treinar a sintaxe.

## 12. Triggers (gatilhos)

Uma trigger é uma regra que o banco executa sozinho quando um certo evento acontece numa tabela. Também é chamada de **evento-condição-ação**:

| Parte | O que é | No exemplo |
| --- | --- | --- |
| Evento | A mudança que dispara a regra (INSERT, UPDATE, DELETE) | Inserção ou atualização em `automoveis` |
| Condição | Um teste, como no WHERE, que decide se a ação roda | `WHEN (NEW.preco_tabela > 500000)` |
| Ação | Um ou mais comandos SQL | Inserir uma linha em `autoCaros` |

No PostgreSQL a trigger **só executa funções**, então são sempre dois passos: (1) criar uma função que `RETURNS trigger` (sem parâmetros; ela lê os dados da linha por variáveis especiais) e (2) criar a trigger que chama essa função.

### 12.1 O exemplo dos slides

Queremos uma tabela só com os carros vendidos por mais de R$ 500.000, sempre atualizada de forma automática.

```sql
create table automoveis (
  codigo varchar(15) primary key, ano integer, fabricante varchar(150),
  modelo varchar(150), pais varchar(150), preco_tabela float not null
);
create table autoCaros (
  codigo varchar(15) references automoveis(codigo),
  valor_venda_anterior float,
  valor_venda_atual float
);

-- passo 1: a função (RETURNS trigger, sem parâmetros)
CREATE OR REPLACE FUNCTION inserircarroscaros() RETURNS trigger AS $$
BEGIN
  INSERT INTO autoCaros VALUES (NEW.codigo, NULL, NEW.preco_tabela);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- passo 2: a trigger
CREATE TRIGGER precoalto
  AFTER INSERT ON automoveis
  FOR EACH ROW
  WHEN (NEW.preco_tabela > 500000)
  EXECUTE PROCEDURE inserircarroscaros();     -- no PostgreSQL 11+ também vale EXECUTE FUNCTION
```

O slide usa o limite 50000 no código (o texto diz 500.000); o importante é a estrutura. Para disparar também em atualizações, recria-se a trigger com `AFTER INSERT OR UPDATE`:

```sql
DROP TRIGGER precoalto ON automoveis;
CREATE TRIGGER precoalto
  AFTER INSERT OR UPDATE ON automoveis
  FOR EACH ROW WHEN (NEW.preco_tabela > 500000)
  EXECUTE PROCEDURE inserircarroscaros();
```

Agora, sempre que um carro for inserido ou tiver o preço atualizado para mais de 500.000, entra uma linha em `autoCaros`. Um carro de 60.000 não dispara nada (a condição `WHEN` é falsa).

### 12.2 NEW, OLD, BEFORE, AFTER e TG\_OP

- `NEW` é a linha nova e `OLD` a linha antiga. `OLD` não faz sentido em INSERT (não havia linha antes), e `NEW` não faz sentido em DELETE (não sobra linha nova).
- `TG_OP` diz qual operação disparou a trigger ('INSERT', 'UPDATE' ou 'DELETE'), para uma mesma função tratar os três casos.
- `FOR EACH ROW` executa a função uma vez por linha afetada.

|  | BEFORE (antes de gravar) | AFTER (depois de gravar) |
| --- | --- | --- |
| INSERT | Alterar os dados antes de inserir (usando NEW) | Pegar o novo id (serial) e atualizar outra tabela |
| UPDATE | Alterar os dados antes de atualizar (usando NEW) | Atualizar outra tabela depois da mudança |
| DELETE | Agir antes de remover (usando OLD) | Diminuir um campo quantidade de outra tabela |

**Regra para escolher:** use BEFORE quando quiser **modificar os dados antes de gravarem** ou **cancelar** a operação; use AFTER quando precisar acessar o dado já gravado (como o id gerado) ou afetar outros registros. Um `RETURN NULL` numa trigger BEFORE **cancela** o INSERT, UPDATE ou DELETE daquela linha; numa AFTER não dá para cancelar nada.

```sql
-- uma função que trata as três operações (esqueleto dos slides)
IF (TG_OP = 'DELETE') THEN
   ...
ELSIF (TG_OP = 'UPDATE') THEN
   ...
ELSIF (TG_OP = 'INSERT') THEN
   ...
END IF;
```

Exemplo de auditoria dos slides (com aspas corrigidas): a cada operação na tabela `funcionarios` grava-se uma linha de log.

```sql
CREATE OR REPLACE FUNCTION funcionario_log_function() RETURNS trigger AS $BODY$
BEGIN
  IF (TG_OP = 'INSERT') THEN
    INSERT INTO funcionarios_auditoria (log_id, data_criacao, operacao_realizada)
    VALUES (NEW.codigo_func, current_timestamp,
            'Operação de inserção. A linha de código ' || NEW.codigo_func || ' foi inserida');
    RETURN NEW;
  ELSIF (TG_OP = 'UPDATE') THEN
    INSERT INTO funcionarios_auditoria (log_id, data_criacao, operacao_realizada)
    VALUES (NEW.codigo_func, current_timestamp,
            'Operação de UPDATE. A linha ' || NEW.codigo_func || ' mudou de ' || OLD.* || ' para ' || NEW.*);
    RETURN NEW;
  ELSIF (TG_OP = 'DELETE') THEN
    INSERT INTO funcionarios_auditoria (log_id, data_criacao, operacao_realizada)
    VALUES (OLD.codigo_func, current_timestamp,
            'Operação DELETE. A linha de código ' || OLD.codigo_func || ' foi excluída');
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$BODY$ LANGUAGE plpgsql;

CREATE TRIGGER trg_log AFTER INSERT OR UPDATE OR DELETE ON funcionarios
  FOR EACH ROW EXECUTE FUNCTION funcionario_log_function();
```

Na função, o `RETURN` depõe conforme a operação: `NEW` em INSERT e UPDATE, `OLD` em DELETE.

### Exercício 12.1 (do professor)

Altere a trigger para que, em caso de UPDATE, sejam armazenados o valor anterior e o atual do carro em `autoCaros`; nos demais casos mantenha o funcionamento (valor anterior nulo).

**Resposta:** só a função muda; a trigger continua a mesma, porque já dispara em INSERT e UPDATE.

```sql
CREATE OR REPLACE FUNCTION inserircarroscaros() RETURNS trigger AS $$
BEGIN
  IF (TG_OP = 'UPDATE') THEN
    INSERT INTO autoCaros VALUES (NEW.codigo, OLD.preco_tabela, NEW.preco_tabela);
  ELSE
    INSERT INTO autoCaros VALUES (NEW.codigo, NULL, NEW.preco_tabela);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
```

No teste: inserir o carro C1 a 800.000 gera `(C1, NULL, 800000)`; atualizá-lo para 900.000 gera `(C1, 800000, 900000)`; baixar para 100.000 não gera linha, porque a condição `WHEN` é falsa.

### Exercício 12.2 (do professor)

Crie outra trigger para que, ao dar DELETE em `automoveis`, o registro correspondente em `autoCaros` seja excluído. Por que precisa ser outra trigger e por que BEFORE?

**Resposta:**

```sql
CREATE OR REPLACE FUNCTION apagarcarroscaros() RETURNS trigger AS $$
BEGIN
  DELETE FROM autoCaros WHERE codigo = OLD.codigo;
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER apagacaro
  BEFORE DELETE ON automoveis
  FOR EACH ROW
  EXECUTE FUNCTION apagarcarroscaros();
```

Precisa ser outra trigger porque o evento é outro (DELETE) e a ordem é outra. Precisa ser **BEFORE** porque `autoCaros.codigo` é chave estrangeira de `automoveis`: se a linha pai fosse apagada primeiro, o banco recusaria (`violates foreign key constraint`) antes de a trigger rodar. Testei os dois: sem a trigger o DELETE do C1 falha; com `BEFORE DELETE` funciona; com `AFTER DELETE` falha do mesmo jeito.

### Exercício 12.3

Crie uma trigger BEFORE INSERT que impeça cadastrar automóvel com `preco_tabela` menor que 1000 (a inserção deve ser ignorada com um aviso), e outra BEFORE que grave o fabricante sempre em maiúsculas.

**Resposta:**

```sql
CREATE OR REPLACE FUNCTION bloqueia_barato() RETURNS trigger AS $$
BEGIN
  IF NEW.preco_tabela < 1000 THEN
    RAISE NOTICE 'Preco muito baixo, insercao cancelada';
    RETURN NULL;                    -- cancela o INSERT desta linha
  END IF;
  RETURN NEW;
END; $$ LANGUAGE plpgsql;

CREATE TRIGGER t_bloqueia BEFORE INSERT ON automoveis
  FOR EACH ROW EXECUTE FUNCTION bloqueia_barato();

CREATE OR REPLACE FUNCTION maiuscula() RETURNS trigger AS $$
BEGIN
  NEW.fabricante := upper(NEW.fabricante);   -- altera a linha antes de gravar
  RETURN NEW;
END; $$ LANGUAGE plpgsql;

CREATE TRIGGER t_upper BEFORE INSERT OR UPDATE ON automoveis
  FOR EACH ROW EXECUTE FUNCTION maiuscula();
```

Inserir um carro de 500 mostra o aviso e nenhuma linha é gravada; inserir 'fiat' grava 'FIAT'. O recurso que só o BEFORE tem é justamente alterar `NEW` e cancelar com `RETURN NULL`.

### Exercício 12.4

Na farmácia, crie uma trigger que diminua o estoque do produto sempre que uma linha for inserida em `item_venda(id, numero_produto, qtd)`.

**Resposta:** AFTER INSERT, pois a baixa afeta outra tabela e não precisa cancelar a operação.

```sql
CREATE OR REPLACE FUNCTION baixa_estoque() RETURNS trigger AS $$
BEGIN
  UPDATE produto SET quantidade = quantidade - NEW.qtd WHERE numero = NEW.numero_produto;
  RETURN NEW;
END; $$ LANGUAGE plpgsql;

CREATE TRIGGER t_baixa AFTER INSERT ON item_venda
  FOR EACH ROW EXECUTE FUNCTION baixa_estoque();
```

Inserir `(numero_produto '000004', qtd 5)` num produto com 30 unidades deixa 25.

## 13. Views, transações, segurança e índices (parte conceitual)

O professor disse que esta parte é mais conceitual na prova, então o foco aqui é entender o porquê de cada recurso e reconhecer a sintaxe.

### 13.1 Views (visões)

Uma view é uma "tabela dinâmica": uma consulta guardada com um nome. Ela não copia os dados; cada vez que é consultada, a consulta por trás dela é executada.

```sql
CREATE VIEW visao AS SELECT * FROM pessoal WHERE depto = 'COMP';

SELECT * FROM visao WHERE nome LIKE 'J%';
-- equivale a: SELECT * FROM (SELECT * FROM pessoal WHERE depto = 'COMP') WHERE nome LIKE 'J%'
```

**Uso em segurança:** você pode dar acesso a uma view e não à tabela, expondo só o que o usuário pode ver:

```sql
CREATE VIEW orcamento_depto AS SELECT depto, SUM(salario) FROM gastos GROUP BY depto;
GRANT SELECT ON orcamento_depto TO fulano;   -- fulano vê os totais, não os salários individuais
```

| Tipo | Comportamento |
| --- | --- |
| View comum | Consulta guardada; sempre reflete os dados atuais |
| `CREATE TEMPORARY VIEW` | Some ao fim da sessão; útil com procedures |
| `CREATE MATERIALIZED VIEW nome AS SELECT ... WITH [NO] DATA` | Guarda o resultado em disco. `WITH DATA` já popula; `WITH NO DATA` define sem popular. Só atualiza com `REFRESH MATERIALIZED VIEW nome;` |

**View atualizável.** INSERT, UPDATE e DELETE numa view só funcionam se: há apenas uma única relação no FROM (tabela ou outra view atualizável); não há funções de agregação; não foi criada com GROUP BY, HAVING, LIMIT, OFFSET, DISTINCT, WITH, UNION, INTERSECT ou EXCEPT; e não é materializada. No teste, inserir numa view com GROUP BY dá `Views containing GROUP BY are not automatically updatable`.

Exemplo do slide:

```sql
CREATE TABLE exemplo (campo1 integer, campo2 integer);
INSERT INTO exemplo VALUES (1,2),(3,4),(5,6),(7,8);
CREATE VIEW teste AS SELECT * FROM exemplo WHERE campo2 = 8;
INSERT INTO teste VALUES (6,6),(6,8);
SELECT * FROM teste;    -- (7,8) e (6,8)   ->  a linha (6,6) entrou na TABELA mas não aparece na view
```

O INSERT na view grava as duas linhas na tabela `exemplo`, mas a view só mostra as que satisfazem `campo2 = 8`. Para impedir isso, crie a view com `WITH CHECK OPTION`: a linha (6,6) seria rejeitada (`new row violates check option`).

### 13.2 Transações e ACID

Transação é um grupo de comandos tratado pelo banco como uma operação só: ou tudo é efetivado, ou nada. Exemplo clássico, a transferência de R$ 200 entre contas:

```sql
BEGIN;                                              -- ou START TRANSACTION
  UPDATE conta SET saldo = saldo + 200 WHERE id = 10;
  UPDATE conta SET saldo = saldo - 200 WHERE id = 11;   -- se der erro (saldo negativo)...
COMMIT;                                             -- ...tudo é cancelado; nada foi aplicado

-- com SAVEPOINT: desfaz só até o ponto marcado
BEGIN;
  UPDATE conta SET saldo = saldo + 200 WHERE id = 10;
  SAVEPOINT meu_savepoint;
  UPDATE conta SET saldo = saldo - 200 WHERE id = 11;   -- erro de saldo negativo
  ROLLBACK TO meu_savepoint;                        -- desfaz o débito, mantém o crédito
  UPDATE conta SET saldo = saldo - 200 WHERE id = 10;
  UPDATE conta SET cheque_especial = cheque_especial + 500 WHERE id = 10;
COMMIT;
```

No PostgreSQL, depois de um erro dentro da transação ela fica abortada: o `COMMIT` seguinte funciona como `ROLLBACK` (no teste, o saldo da conta 10 continuou 1000). O erro de saldo negativo vem de uma restrição: `ALTER TABLE conta ADD CONSTRAINT saldo_nao_negativo CHECK (saldo >= 0);`.

| Propriedade | O que garante | Quem cuida no SGBD |
| --- | --- | --- |
| Atomicidade | Tudo ou nada | Gerenciador de recuperação (log) |
| Consistência | Leva o banco de um estado válido a outro válido | Restrições de integridade e o programador |
| Isolamento | Transações simultâneas não interferem entre si | Controle de concorrência |
| Durabilidade | Depois do COMMIT, a alteração não se perde, mesmo com falha | Gerenciador de recuperação (log) |

- **Atomicidade:** se a transação falha no meio, o SGBD **desfaz (UNDO)** o que ela já tinha alterado. Falta energia depois do crédito e antes do débito: ao voltar, o crédito é desfeito.
- **Durabilidade:** toda alteração é gravada primeiro num **log** em disco (no PostgreSQL, o **WAL**, Write-Ahead Log); o COMMIT só é confirmado depois que o log está no disco. Após uma falha, o SGBD **refaz (REDO)** as transações confirmadas a partir do log.
- **Consistência:** parte vem das restrições (PK, FK, NOT NULL, CHECK); parte depende da lógica do programador (a soma dos saldos das duas contas deve ser a mesma antes e depois).

### 13.3 Concorrência: anomalias e bloqueios

Como o SGBD atende muitos usuários, as operações de transações diferentes são **intercaladas**; a ordem em que executam é o **escalonamento (schedule)**. O isolamento exige que o resultado seja igual ao de alguma execução serial (escalonamento **serializável**). Sem controle, surgem quatro anomalias:

| Anomalia | O que acontece | Exemplo |
| --- | --- | --- |
| Atualização perdida | Duas transações leem o mesmo valor, calculam e gravam; a segunda gravação apaga a primeira | Saldo 1000: depósito de 200 e saque de 100 leem 1000; o saldo final fica 900 em vez de 1100 |
| Leitura suja | Lê-se um dado alterado por outra transação que ainda não fez COMMIT (e depois faz ROLLBACK) | T2 libera crédito com base num saldo de 1200 que nunca existiu |
| Leitura não repetível | A mesma transação lê o mesmo dado duas vezes e obtém valores diferentes (outra transação alterou e confirmou entre as leituras) | T1 lê saldo 1000 e depois 500 |
| Leitura fantasma | A mesma consulta devolve um conjunto diferente de **linhas** (outra transação inseriu ou removeu linhas que satisfazem a condição) | `COUNT(*) ... WHERE saldo > 1000` devolve 5 e depois 6 |

A diferença entre as duas últimas: na não repetível, o **valor** de uma linha já lida muda; na fantasma, **surgem ou somem linhas**.

**Bloqueios (locks):** antes de acessar um dado, a transação pede um bloqueio. **Compartilhado (S)** é para leitura e várias transações podem ter S no mesmo dado; **exclusivo (X)** é para escrita e só uma transação pode ter. Se o pedido é incompatível com um bloqueio já concedido, a transação espera.

| Pede \\ Concedido | S | X |
| --- | --- | --- |
| S | sim | espera |
| X | espera | espera |

Para evitar a atualização perdida, a leitura já pode pegar o bloqueio exclusivo: `SELECT saldo FROM conta WHERE id = 10 FOR UPDATE;` dentro da transação. Melhor ainda, deixe a conta no próprio UPDATE, que já bloqueia a linha: `UPDATE conta SET saldo = saldo + 200 WHERE id = 10;`. O problema aparece quando a aplicação faz SELECT, calcula e grava o valor pronto (`SET saldo = 1200`).

### 13.4 Segurança: usuários, privilégios, roles e senhas

Os bancos têm **usuários do banco** (diferentes dos usuários da aplicação) com privilégios sobre objetos (tabelas, views, funções). Um usuário novo, por padrão, não consegue acessar nada que não seja dele; os privilégios vêm por GRANT.

```sql
-- criar usuário
CREATE USER victorstroele WITH PASSWORD '123456';      -- PostgreSQL
-- Oracle:     CREATE USER victorstroele IDENTIFIED BY 123456;
-- SQL Server: CREATE LOGIN loginusuario WITH PASSWORD = '...';  CREATE USER usuario FOR LOGIN loginusuario;

-- conceder
GRANT SELECT ON dependente TO victorstroele;
GRANT SELECT, UPDATE ON empregado TO victorstroele;
GRANT UPDATE (salario) ON funcionario TO carlos;        -- só a coluna salario
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA gestao TO victorstroele;
GRANT ALL PRIVILEGES ON empregado TO victorstroele WITH GRANT OPTION;

-- revogar
REVOKE INSERT ON empregado FROM victorstroele;
REVOKE ALL PRIVILEGES ON ALL TABLES IN SCHEMA gestao FROM victorstroele;
```

- Privilégios comuns sobre tabelas: **SELECT** (ler), **INSERT** (inserir), **UPDATE** (atualizar), **DELETE** (apagar). `ALL PRIVILEGES` dá todos, inclusive criar chaves estrangeiras e triggers; em um DATABASE, `ALL` dá CREATE, CONNECT e TEMPORARY.
- **WITH GRANT OPTION:** quem recebe pode conceder o mesmo privilégio a outros, no seu nível de acesso (vira quase um administrador).
- **REVOKE** tem a mesma sintaxe do GRANT, mas retira (com `FROM` no lugar de `TO`).

**Roles** agrupam usuários com o mesmo perfil: os privilégios são dados à role, e o DBA só escolhe a qual role cada usuário pertence.

```sql
CREATE ROLE datareaders;
GRANT SELECT ON empregado, departamento, dependente TO datareaders;
GRANT datareaders TO victorstroele;       -- o usuário herda os privilégios da role
REVOKE datareaders FROM victorstroele;
DROP ROLE datareaders;
```

Detalhe confirmado no teste: com `GRANT UPDATE (saldo) ON conta TO carlos`, o `UPDATE ... SET saldo = ... WHERE id = 10` ainda foi negado, porque o WHERE lê a coluna `id` e carlos não tinha SELECT. Para atualizar com filtro, o usuário precisa também de SELECT nas colunas usadas.

**Guardando senhas.** Não se grava a senha, e sim o **hash** dela (`md5('teste')`, `sha256('teste')`): se o banco vazar, a senha original não aparece. Mas senhas comuns têm hashes conhecidos (o hash de '123456' é sempre o mesmo), então se usa **salt**: em vez de `sha256(senha)` grava-se `sha256(salt + senha)`, com um texto longo e aleatório. A extensão `pgcrypto` faz isso: `crypt('minhasenha', gen_salt('bf'))` já aplica o salt, e para conferir compara-se `hash = crypt(senha_digitada, hash)`.

### 13.5 Índices

Índice é uma estrutura auxiliar que permite ao banco achar linhas sem varrer a tabela inteira (como o índice remissivo de um livro).

| Organização dos dados | Busca | Inclusão |
| --- | --- | --- |
| Sem ordenação | O(n), busca linear | O(1), só incluir no fim |
| Com ordenação | O(log n), busca binária | O(n), preciso reorganizar |

- **Índice primário:** associado à chave primária; aponta para o registro que tem aquela chave. **Secundário:** chave que não é a primária; a entrada aponta para todos os registros com aquele valor.
- **Quando criar:** colunas muito usadas no WHERE e chaves estrangeiras (que entram nos JOINs). PK e UNIQUE já ganham índice automático.
- **Custo:** índices sobrecarregam o banco, porque toda nova inclusão atualiza todos os índices; por isso não se recomenda criar índices antes da carga inicial. Normalmente quem decide usar o índice é o otimizador, não o usuário.
- **Estruturas:** **B-Tree** (a mais comum; como uma árvore binária, mas cada nó tem várias chaves e a decisão é em qual dos ramos descer; no pior caso são n\[x\] + 1 decisões por nó) e **Hashing** (uma função hash mapeia a chave para a página onde o dado está, sem varrer o índice).
- **UNIQUE:** um índice UNIQUE (ou a constraint UNIQUE) impede valores repetidos; prefira declarar a restrição em vez de criar o índice manualmente, para não duplicar a informação.

```sql
CREATE INDEX idx_produto_cgc ON produto (cgc);   -- sintaxe padrão de índice secundário
```

### Perguntas conceituais, com resposta

1. **Qual propriedade ACID o log WAL garante?** Atomicidade (desfazer com UNDO) e Durabilidade (refazer com REDO).
2. **O saldo era 1000; um depósito de 200 e um saque de 100 rodam ao mesmo tempo e o saldo final é 900. Que anomalia é essa e como evitar?** Atualização perdida; evite com bloqueio exclusivo (`SELECT ... FOR UPDATE`) ou fazendo a conta no próprio UPDATE (`saldo = saldo + 200`).
3. **T1 faz `SELECT COUNT(*)` duas vezes e vê 5 e depois 6, sem alterar nada. Que anomalia?** Leitura fantasma (apareceu uma linha inserida e confirmada por outra transação).
4. **Por que uma view ajuda na segurança?** Permite dar acesso só às colunas e linhas que o usuário pode ver, sem liberar a tabela.
5. **Diferença entre view comum e materializada?** A comum executa a consulta a cada uso e está sempre atual; a materializada guarda o resultado e só se atualiza com `REFRESH MATERIALIZED VIEW`.
6. **Para que serve o salt?** Evitar que senhas comuns tenham hashes conhecidos e iguais em todos os bancos; torna o hash único e dificulta ataques por tabela de hashes.
7. **Duas transações pedem bloqueio S no mesmo dado. O que acontece? E uma pede S e outra X?** S com S: ambas passam. S com X (em qualquer ordem): a segunda espera.
8. **Quando um índice atrapalha?** Em tabelas com muitas inclusões e atualizações, pois cada índice precisa ser atualizado junto; e na carga inicial de dados.

## 14. Simulado final (com gabarito)

Faça sem olhar as respostas, com papel e caneta, como na prova (sem consulta). Depois confira. Tempo sugerido: 2 horas. Use o banco da farmácia da seção 6.4 (tabelas `produto`, `fabricante`, `medicamento`, `perfumaria`, `venda`, `perfumaria_venda`, `medicamento_receita_venda`).

### Parte A: criar tabelas e restrições

**A1.** Crie as tabelas `cliente` (cpf com 11 caracteres, chave primária; nome obrigatório; email único; cidade com padrão 'Juiz de Fora') e `pedido` (id automático; cpf do cliente obrigatório, chave estrangeira com exclusão e atualização em cascata; data obrigatória com padrão hoje; valor numérico de 10 dígitos e 2 casas, que deve ser maior que zero).

**A2.** Acrescente em `produto` a coluna `ativo` (boolean, padrão true) e depois uma restrição que impeça `quantidade` negativa.

**A3.** Qual é a diferença entre `ON DELETE CASCADE` e `ON DELETE SET NULL`? E o que acontece com `NO ACTION` quando se tenta apagar o pai?

### Parte B: inserção, atualização e remoção

**B1.** Insira o cliente 'Ana' (cpf 11111111111, email a@x.com) e um pedido de 50,00 para ela. Depois tente inserir um pedido de -5 e um pedido para o cpf 99999999999. O que acontece em cada caso?

**B2.** Aumente em 10% o preço dos medicamentos de tarja 'SM', mostrando os números e preços novos.

**B3.** Apague o cliente Ana. O que acontece com os pedidos dela?

### Parte C: consultas

**C1.** Produtos com preço acima da média.

**C2.** Nome de cada produto e do seu fabricante, incluindo os produtos sem fabricante.

**C3.** Para cada fabricante com pelo menos 2 produtos, a quantidade de produtos e o preço médio.

**C4.** Produtos que nunca foram vendidos.

**C5.** Fabricantes sem nenhum produto.

**C6.** Clientes que compraram algum medicamento sem receita.

**C7.** Total gasto por cliente em perfumaria (quantidade x preço), do maior para o menor.

**C8.** Quantidade de vendas por cidade.

### Parte D: função e trigger

**D1.** Escreva a função `estoque_total(pCgc varchar)` que retorne a soma das quantidades em estoque dos produtos de um fabricante.

**D2.** Crie uma trigger que, ao inserir uma linha em `perfumaria_venda`, diminua a quantidade em estoque do produto vendido. Diga se é BEFORE ou AFTER e por quê.

### Parte E: conceitual

**E1.** Defina atomicidade e durabilidade e diga o que o SGBD usa para garantí-las. **E2.** Diferencie leitura não repetível de leitura fantasma. **E3.** Por que não se guarda a senha em texto puro? Para que serve o salt? **E4.** Qual a diferença entre `GRANT ... WITH GRANT OPTION` e um GRANT comum? **E5.** Quando uma view não aceita INSERT? Para que serve `WITH CHECK OPTION`? **E6.** Vantagens e desvantagens de criar um índice.

---

## Gabarito do simulado

### A1

```sql
CREATE TABLE cliente (
  cpf    char(11) PRIMARY KEY,
  nome   varchar(60) NOT NULL,
  email  varchar(80) UNIQUE,
  cidade varchar(40) DEFAULT 'Juiz de Fora'
);

CREATE TABLE pedido (
  id          serial PRIMARY KEY,
  cpf_cliente char(11) NOT NULL REFERENCES cliente(cpf) ON DELETE CASCADE ON UPDATE CASCADE,
  data        date NOT NULL DEFAULT current_date,
  valor       numeric(10,2) CHECK (valor > 0)
);
```

A mesma coisa com as restrições nomeadas (forma que o professor valoriza) usa `CONSTRAINT nome ...` no fim: `CONSTRAINT pk_pedido PRIMARY KEY (id), CONSTRAINT fk_pedido_cliente FOREIGN KEY (cpf_cliente) REFERENCES cliente(cpf) ON DELETE CASCADE ON UPDATE CASCADE, CONSTRAINT ck_valor CHECK (valor > 0)`.

### A2

```sql
ALTER TABLE produto ADD COLUMN ativo boolean DEFAULT true;
ALTER TABLE produto ADD CONSTRAINT ck_qtd_nao_negativa CHECK (quantidade >= 0);
```

### A3

`CASCADE` propaga: apagar o pai apaga também os filhos. `SET NULL` apaga o pai e coloca NULL na chave estrangeira dos filhos (a coluna não pode ser NOT NULL). `NO ACTION` (o padrão) recusa a exclusão do pai se houver filhos, com erro de violação de chave estrangeira; RESTRICT é parecido, mas a checagem não pode ser adiada até o fim da transação.

### B1

```sql
INSERT INTO cliente (cpf, nome, email) VALUES ('11111111111', 'Ana', 'a@x.com');
INSERT INTO pedido (cpf_cliente, valor) VALUES ('11111111111', 50.00);   -- ok
INSERT INTO pedido (cpf_cliente, valor) VALUES ('11111111111', -5);       -- ERRO: viola a restrição CHECK (valor > 0)
INSERT INTO pedido (cpf_cliente, valor) VALUES ('99999999999', 10);       -- ERRO: chave estrangeira, o cpf não existe em cliente
```

A cidade da Ana entra como 'Juiz de Fora' (DEFAULT) e a data do pedido como a data de hoje.

### B2

```sql
UPDATE produto SET preco_unitario = ROUND(preco_unitario * 1.10, 2)
 WHERE numero IN (SELECT numero FROM medicamento WHERE tarja = 'SM')
RETURNING numero, preco_unitario;
-- 000001 -> 13,75      000008 -> 16,50
```

### B3

```sql
DELETE FROM cliente WHERE cpf = '11111111111';
```

Os pedidos dela são apagados junto (`ON DELETE CASCADE`); no teste, a contagem de pedidos foi a zero.

### C1

```sql
SELECT nome_comercial, preco_unitario FROM produto
 WHERE preco_unitario > (SELECT AVG(preco_unitario) FROM produto)
 ORDER BY preco_unitario DESC;
-- Perfume Rosa 120,00 e Perfume Lua 95,00   (média 43,19)
```

### C2

```sql
SELECT p.nome_comercial, f.nome AS fabricante
  FROM produto p LEFT JOIN fabricante f ON f.cgc = p.cgc
 ORDER BY p.numero;
-- 8 linhas; a Vitamina C aparece com fabricante vazio (NULL)
```

Um INNER JOIN daria só 7 linhas, perdendo a Vitamina C.

### C3

```sql
SELECT f.nome, COUNT(*) AS qtd_produtos, ROUND(AVG(p.preco_unitario), 2) AS preco_medio
  FROM fabricante f JOIN produto p ON p.cgc = f.cgc
 GROUP BY f.nome
HAVING COUNT(*) >= 2
 ORDER BY f.nome;
-- EMS 2 / 23,00     Natura 3 / 79,00     Neo Quimica 2 / 23,75
```

Condição sobre o resultado de agregação vai em HAVING; WHERE não aceita COUNT.

### C4

```sql
SELECT p.numero, p.nome_comercial FROM produto p
 WHERE NOT EXISTS (SELECT 1 FROM perfumaria_venda pv WHERE pv.numero_perfume = p.numero)
   AND NOT EXISTS (SELECT 1 FROM medicamento_receita_venda m WHERE m.numero_medicamento = p.numero)
 ORDER BY p.numero;
-- 000007 Termometro e 000008 Vitamina C
```

### C5

```sql
SELECT f.nome FROM fabricante f LEFT JOIN produto p ON p.cgc = f.cgc
 WHERE p.numero IS NULL;
-- Boticario
```

O WHERE com `IS NULL` fica depois do LEFT JOIN, de propósito: o objetivo é filtrar os que não casaram.

### C6

```sql
SELECT DISTINCT v.nome_cliente
  FROM venda v JOIN medicamento_receita_venda m ON m.numero_nota = v.numero_nota
 WHERE m.crm IS NULL;
-- Bruno
```

Cuidado: `crm = NULL` nunca é verdadeiro; para testar nulo é sempre `IS NULL`.

### C7

```sql
SELECT v.nome_cliente, SUM(pv.quantidade * p.preco_unitario) AS total_perfumaria
  FROM venda v
  JOIN perfumaria_venda pv ON pv.numero_nota = v.numero_nota
  JOIN produto p ON p.numero = pv.numero_perfume
 GROUP BY v.nome_cliente
 ORDER BY total_perfumaria DESC;
-- Ana 240,00     Bruno 95,00     Diego 66,00
```

### C8

```sql
SELECT cidade_cliente, COUNT(*) FROM venda GROUP BY cidade_cliente ORDER BY 2 DESC, 1;
-- Juiz de Fora 2     Belo Horizonte 1     Rio de Janeiro 1
```

### D1

```sql
CREATE OR REPLACE FUNCTION estoque_total(pCgc varchar) RETURNS bigint AS $$
  SELECT COALESCE(SUM(quantidade), 0) FROM produto WHERE cgc = pCgc;
$$ LANGUAGE sql;

select estoque_total('IJKL');    -- 43
```

O COALESCE devolve 0 para um fabricante sem produtos, em vez de NULL.

### D2

```sql
CREATE OR REPLACE FUNCTION baixa_estoque_perfume() RETURNS trigger AS $$
BEGIN
  UPDATE produto SET quantidade = quantidade - NEW.quantidade
   WHERE numero = NEW.numero_perfume;
  RETURN NEW;
END; $$ LANGUAGE plpgsql;

CREATE TRIGGER t_baixa_perfume AFTER INSERT ON perfumaria_venda
  FOR EACH ROW EXECUTE FUNCTION baixa_estoque_perfume();
```

AFTER, porque a baixa afeta outra tabela e não precisa alterar nem cancelar a linha inserida. (Aceita-se BEFORE se a justificativa for coerente, desde que retorne `NEW`.)

### E1

Atomicidade: a transação é tudo ou nada; se falha no meio, o que já foi feito é desfeito. Durabilidade: depois do COMMIT a alteração não se perde, mesmo com falha de energia. Ambas dependem do **log** (WAL no PostgreSQL): UNDO para desfazer transações incompletas e REDO para refazer as confirmadas.

### E2

Na leitura não repetível, o **valor** de uma linha já lida muda entre duas leituras na mesma transação (houve UPDATE confirmado por outra). Na fantasma, a mesma consulta devolve **linhas a mais ou a menos** (houve INSERT ou DELETE confirmado por outra).

### E3

Se o banco vazar, quem tiver a tabela lê todas as senhas. Guardando o hash (md5, sha256), a senha não aparece, mas senhas comuns geram hashes conhecidos. O **salt** é um texto aleatório e longo concatenado à senha antes do hash, o que torna cada hash único e inútil para ataques de tabela pronta (pgcrypto: `crypt(senha, gen_salt('bf'))`).

### E4

No GRANT comum o usuário só usa o privilégio. Com `WITH GRANT OPTION` ele também pode conceder esse privilégio a outros usuários.

### E5

A view não aceita INSERT, UPDATE ou DELETE quando tem mais de uma tabela no FROM (join), agregação, GROUP BY, HAVING, DISTINCT, LIMIT, UNION etc., ou quando é materializada. `WITH CHECK OPTION` faz o banco rejeitar inserções e atualizações feitas pela view que gerariam linhas que a própria view não enxerga (como inserir `campo2 = 6` numa view com `WHERE campo2 = 8`).

### E6

Vantagem: busca muito mais rápida em colunas usadas no WHERE e nos JOINs (O(log n) em vez de varrer a tabela). Desvantagens: ocupa espaço e deixa INSERT, UPDATE e DELETE mais lentos, porque todos os índices precisam ser atualizados; por isso não se criam índices antes da carga inicial.

## 15. Cola rápida de sintaxe

Para revisar na véspera. Tudo em PostgreSQL.

### Tabelas e restrições

```sql
CREATE TABLE t (
  id      serial PRIMARY KEY,
  nome    varchar(50) NOT NULL,
  email   varchar(80) UNIQUE,
  status  char(1) DEFAULT 'A',
  preco   numeric(10,2) CHECK (preco >= 0),
  id_pai  integer REFERENCES pai(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT ck_status CHECK (status IN ('A','I'))
);
CREATE TABLE ligacao (a int, b int, PRIMARY KEY (a, b),
  FOREIGN KEY (a) REFERENCES ta(id), FOREIGN KEY (b) REFERENCES tb(id));

ALTER TABLE t ADD COLUMN obs text;
ALTER TABLE t DROP COLUMN obs;
ALTER TABLE t ALTER COLUMN nome TYPE varchar(100);
ALTER TABLE t ALTER COLUMN status SET DEFAULT 'A';
ALTER TABLE t ALTER COLUMN nome SET NOT NULL;
ALTER TABLE t ADD CONSTRAINT uq_email UNIQUE (email);
ALTER TABLE t ADD CONSTRAINT fk_pai FOREIGN KEY (id_pai) REFERENCES pai(id);
ALTER TABLE t ADD CONSTRAINT ck_preco CHECK (preco > 0) NOT VALID;   -- não confere linhas antigas
ALTER TABLE t VALIDATE CONSTRAINT ck_preco;
ALTER TABLE t DROP CONSTRAINT ck_preco;
ALTER TABLE t RENAME TO t2;
DROP TABLE t2 [CASCADE];
```

Ações da chave estrangeira: `NO ACTION` (padrão, recusa), `RESTRICT` (recusa, sem adiar), `CASCADE` (propaga), `SET NULL`, `SET DEFAULT`.

### Inserção, atualização, remoção

```sql
INSERT INTO t (nome, preco) VALUES ('A', 10), ('B', 20);
INSERT INTO t2 (nome) SELECT nome FROM t WHERE preco > 10;
UPDATE t SET preco = preco * 1.1, status = 'I' WHERE id = 3;
DELETE FROM t WHERE preco IS NULL;
UPDATE ... RETURNING *;   -- também vale em INSERT e DELETE
```

### SELECT na ordem em que se escreve

```sql
SELECT   DISTINCT colunas, AGREGACAO(x) AS apelido, CASE WHEN c THEN 'a' ELSE 'b' END
FROM     t1 a
  [INNER] JOIN t2 b ON a.id = b.id_a
  LEFT  JOIN t3 c ON c.id = a.id_c
WHERE    condicao_por_linha            -- aqui não entra agregação
GROUP BY colunas_nao_agregadas
HAVING   condicao_do_grupo             -- aqui entra COUNT, SUM...
ORDER BY coluna [DESC]
LIMIT n;
```

A ordem em que o banco executa é outra: FROM/JOIN, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT.

| Preciso de... | Use |
| --- | --- |
| Testar nulo | `IS NULL` / `IS NOT NULL` (nunca `= NULL`) |
| Trocar nulo por valor | `COALESCE(x, 0)` |
| Texto parecido | `LIKE 'J%'` (`%` qualquer sequência, `_` um caractere) |
| Intervalo | `BETWEEN a AND b` (inclusive nos dois lados) |
| Lista | `IN (1,2,3)`; cuidado: `NOT IN` com NULL na lista não devolve nada |
| Quem tem / não tem relação | `EXISTS` / `NOT EXISTS`, ou `LEFT JOIN ... WHERE x IS NULL` |
| "Todos os..." (divisão) | `NOT EXISTS` duplo, ou `GROUP BY ... HAVING COUNT(DISTINCT x) = (SELECT COUNT(*) ...)` |
| Contar | `COUNT(*)` conta linhas; `COUNT(col)` ignora NULL; `COUNT(DISTINCT col)` |
| Junta incluindo os sem par | `LEFT JOIN` (a tabela da esquerda manda) |
| Filtro no lado direito do LEFT JOIN | colocar no `ON`, não no WHERE |

### Função e trigger

```sql
CREATE OR REPLACE FUNCTION nome(p1 tipo, p2 tipo) RETURNS tipo AS $$
DECLARE
  v integer;
  r record;
BEGIN
  SELECT col INTO v FROM t WHERE id = p1;
  IF v IS NULL THEN RAISE EXCEPTION 'erro %', p1;
  ELSIF v > 10 THEN RAISE NOTICE 'aviso';
  ELSE ...
  END IF;
  FOR r IN SELECT * FROM t LOOP ... END LOOP;
  RETURN v;
END; $$ LANGUAGE plpgsql;

-- retornos: void | tipo | setof tabela | TABLE(col tipo, ...) | trigger

CREATE FUNCTION f_trg() RETURNS trigger AS $$
BEGIN
  -- NEW, OLD, TG_OP ('INSERT'|'UPDATE'|'DELETE')
  RETURN NEW;      -- DELETE: RETURN OLD; BEFORE e cancelar: RETURN NULL
END; $$ LANGUAGE plpgsql;

CREATE TRIGGER nome {BEFORE | AFTER} {INSERT | UPDATE | DELETE [OR ...]} ON tabela
  FOR EACH ROW [WHEN (condicao)]
  EXECUTE FUNCTION f_trg();

DROP TRIGGER nome ON tabela;
DROP FUNCTION nome(tipos);
```

### Views, transações, privilégios

```sql
CREATE VIEW v AS SELECT ...;   CREATE VIEW v AS SELECT ... WITH CHECK OPTION;
CREATE MATERIALIZED VIEW mv AS SELECT ... WITH DATA;   REFRESH MATERIALIZED VIEW mv;

BEGIN;  ...  SAVEPOINT sp;  ...  ROLLBACK TO sp;  ...  COMMIT;   -- ou ROLLBACK;

CREATE USER u WITH PASSWORD 'x';     CREATE ROLE r;     GRANT r TO u;
GRANT SELECT, UPDATE ON t TO u [WITH GRANT OPTION];
GRANT UPDATE (coluna) ON t TO u;
REVOKE INSERT ON t FROM u;

CREATE INDEX idx ON t (coluna);
```

### Para não esquecer

1. ACID: Atomicidade, Consistência, Isolamento, Durabilidade.
2. Anomalias: atualização perdida, leitura suja, leitura não repetível, leitura fantasma.
3. Bloqueios: S com S passa; qualquer combinação com X espera.
4. BEFORE altera ou cancela; AFTER mexe em outras tabelas.
5. Em trigger, a função não tem parâmetros e retorna `trigger`.
6. As aspas dos slides são curvas; no código e na prova use aspas simples retas.
7. Chave estrangeira bloqueia apagar o pai (a menos que seja CASCADE ou SET NULL).
8. Ao escrever `GROUP BY`, toda coluna do SELECT que não é agregada precisa estar nele.

---

## 16. BDs orientados a objetos e objeto-relacionais (SQL-3)

Atenção: esta parte consta na ementa da prova, mas **não estava nos slides que você enviou**. O conteúdo abaixo é o conceito geral da disciplina; confira com o material da aula do professor sobre OO e OR, que é conceitual.

### 16.1 Por que existem

O modelo relacional tem limites: dados são tabelas de valores simples (primeira forma normal), sem comportamento (métodos) e com um "descasamento" em relação às linguagens orientadas a objetos, que trabalham com objetos complexos, herança e referências. Duas respostas:

|  | BD orientado a objetos (BDOO / SGBDOO) | BD objeto-relacional (BDOR / SGBDOR) |
| --- | --- | --- |
| Ideia | Guardar objetos diretamente, como na linguagem de programação | Manter o modelo relacional e estendê-lo com recursos de objetos |
| Estrutura | Classes, objetos com identificador (OID), atributos e métodos, herança | Tabelas, mais tipos definidos pelo usuário, tipos compostos, coleções, herança de tabelas |
| Consulta | OQL (padrão ODMG) ou navegação por referências | SQL estendido (SQL:1999, chamado SQL-3) |
| Exemplos | db4o, ObjectDB, Versant | PostgreSQL, Oracle, DB2 |

### 16.2 Conceitos de objetos

- **Identidade de objeto (OID):** todo objeto tem um identificador único e imutável, independente dos valores dos atributos (no relacional, a identidade vem da chave primária, que é um valor e pode mudar).
- **Encapsulamento:** o objeto esconde os dados atrás de métodos.
- **Herança:** uma subclasse herda atributos e métodos da superclasse.
- **Polimorfismo:** o mesmo método se comporta de formas diferentes conforme o tipo do objeto.
- **Objetos complexos:** atributos que são outros objetos, conjuntos ou listas (um pedido que contém seus itens dentro dele).

### 16.3 O que o SQL-3 (SQL:1999 em diante) acrescentou

Tipos definidos pelo usuário (UDT), tipos compostos (linha), coleções (arrays, multiconjuntos), referências entre objetos, herança de tipos e de tabelas, métodos e funções definidas pelo usuário, e também triggers, consultas recursivas e tipos de dados grandes (LOB). Boa parte do conteúdo das seções 11 e 12 (funções e triggers) faz parte dessa evolução.

### 16.4 Exemplos no PostgreSQL (testados)

```sql
-- tipo composto (um atributo estruturado)
CREATE TYPE endereco AS (rua varchar(50), cidade varchar(30), cep char(8));

-- tabela com tipo composto e array (atributo multivalorado)
CREATE TABLE pessoa (
  cpf       char(11) PRIMARY KEY,
  nome      varchar(50),
  end_res   endereco,
  telefones text[]
);

INSERT INTO pessoa VALUES ('1', 'Ana', ROW('Rua A','Juiz de Fora','36000000'),
                           ARRAY['3211-1111','99999-0000']);

SELECT nome, (end_res).cidade, telefones[1] FROM pessoa;   -- Ana | Juiz de Fora | 3211-1111

-- herança de tabelas
CREATE TABLE aluno (matricula varchar(10), curso varchar(30)) INHERITS (pessoa);

SELECT nome FROM pessoa;        -- traz pessoas E alunos (Ana e Bia)
SELECT nome FROM ONLY pessoa;   -- só as pessoas que não são alunos (Ana)

-- domínio: tipo com restrição embutida
CREATE DOMAIN cpf_d AS char(11) CHECK (VALUE ~ '^[0-9]{11}$');
```

A tabela `aluno` herda todas as colunas de `pessoa` e acrescenta as suas. Uma consulta na tabela-pai enxerga também as linhas das filhas, e `ONLY` restringe ao pai. Aviso: no PostgreSQL a herança não propaga chave primária nem chave estrangeira para a filha, então o mesmo CPF poderia aparecer duas vezes (uma em cada tabela). Na prova, o que importa é reconhecer a ideia.

### 16.5 Perguntas conceituais, com resposta

1. **Diferença entre BDOO e BDOR?** O BDOO armazena objetos no modelo da linguagem de programação, com classes, métodos e OID; o BDOR continua relacional e ganha extensões de objetos (UDT, coleções, herança), consultadas com SQL-3.
2. **O que é OID e como difere da chave primária?** Identificador interno, único e imutável, independente dos valores; a chave primária é um valor de atributo escolhido pelo projetista e pode mudar.
3. **Cite três recursos que o SQL-3 trouxe ao relacional.** Tipos definidos pelo usuário, coleções (arrays) e herança de tipos ou tabelas (também vale: referências, métodos, triggers).
4. **Por que o modelo relacional "puro" tem dificuldade com objetos complexos?** Os atributos são atômicos e não há comportamento nem herança; um objeto complexo precisa ser quebrado em várias tabelas e remontado com joins.
