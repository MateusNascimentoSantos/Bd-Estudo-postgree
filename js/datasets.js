// Bancos de exemplo usados no laboratório e nos desafios (PostgreSQL).
export const FARMACIA = `
CREATE TABLE fabricante (cgc varchar(50) NOT NULL, nome varchar(50) NOT NULL, endereco varchar(50), CONSTRAINT pk_fabricante PRIMARY KEY (cgc));
CREATE TABLE produto (numero varchar(50) NOT NULL, nome_comercial varchar(50) NOT NULL, tipo_embalagem varchar(50), quantidade integer, preco_unitario numeric(10,2), cgc varchar(50), CONSTRAINT pk_produto PRIMARY KEY (numero), CONSTRAINT fk_produto_fabricante FOREIGN KEY (cgc) REFERENCES fabricante (cgc));
CREATE TABLE medicamento (numero varchar(50) NOT NULL, tarja varchar(50), formula varchar(50), CONSTRAINT pk_medicamento PRIMARY KEY (numero), CONSTRAINT fk_medicamento_produto FOREIGN KEY (numero) REFERENCES produto (numero));
CREATE TABLE perfumaria (numero varchar(50) NOT NULL, tipo varchar(50), CONSTRAINT pk_perfumaria PRIMARY KEY (numero), CONSTRAINT fk_perfumaria_produto FOREIGN KEY (numero) REFERENCES produto (numero));
CREATE TABLE venda (numero_nota varchar(50) NOT NULL, data date NOT NULL, nome_cliente varchar(50), cidade_cliente varchar(50) DEFAULT 'Juiz de Fora', CONSTRAINT pk_venda PRIMARY KEY (numero_nota));
CREATE TABLE receita_medica (crm varchar(50) NOT NULL, numero varchar(50) NOT NULL, data date NOT NULL, nome_medico varchar(50), CONSTRAINT pk_receita_medica PRIMARY KEY (crm, numero));
CREATE TABLE perfumaria_venda (numero_perfume varchar(50) NOT NULL, numero_nota varchar(50) NOT NULL, quantidade integer, imposto numeric(10,2), CONSTRAINT pk_perfumaria_venda PRIMARY KEY (numero_perfume, numero_nota), CONSTRAINT fk_pv_perfumaria FOREIGN KEY (numero_perfume) REFERENCES perfumaria (numero), CONSTRAINT fk_pv_venda FOREIGN KEY (numero_nota) REFERENCES venda (numero_nota));
CREATE TABLE medicamento_receita_venda (numero_medicamento varchar(50) NOT NULL, numero_nota varchar(50) NOT NULL, crm varchar(50), numero_receita varchar(50), quantidade integer, imposto numeric(10,2), CONSTRAINT pk_mrv PRIMARY KEY (numero_medicamento, numero_nota), CONSTRAINT fk_mrv_medicamento FOREIGN KEY (numero_medicamento) REFERENCES medicamento (numero), CONSTRAINT fk_mrv_venda FOREIGN KEY (numero_nota) REFERENCES venda (numero_nota), CONSTRAINT fk_mrv_receita FOREIGN KEY (crm, numero_receita) REFERENCES receita_medica (crm, numero));

INSERT INTO fabricante VALUES ('ABCD','Neo Quimica','Rua A'),('EFGH','EMS','Rua B'),('IJKL','Natura','Rua C'),('MNOP','Boticario','Rua D');
INSERT INTO produto VALUES
 ('000001','Dipirona','C',50,12.50,'ABCD'),
 ('000002','Amoxicilina','C',20,35.00,'ABCD'),
 ('000003','Rivotril','V',10,28.00,'EFGH'),
 ('000004','Perfume Rosa','F',5,120.00,'IJKL'),
 ('000005','Perfume Lua','F',8,95.00,'IJKL'),
 ('000006','Hidratante','T',30,22.00,'IJKL'),
 ('000007','Termometro','U',15,18.00,'EFGH'),
 ('000008','Vitamina C','C',40,15.00,NULL);
INSERT INTO medicamento VALUES ('000001','SM','Dipirona sodica'),('000002','TV','Amoxicilina'),('000003','TP','Clonazepam'),('000008','SM','Acido ascorbico');
INSERT INTO perfumaria VALUES ('000004','Feminino'),('000005','Masculino'),('000006','Corporal');
INSERT INTO venda VALUES ('0001','2013-03-10','Ana','Juiz de Fora'),('0002','2013-07-22','Bruno','Rio de Janeiro'),('0003','2014-01-15','Carla','Juiz de Fora'),('0004','2013-11-05','Diego','Belo Horizonte');
INSERT INTO receita_medica VALUES ('CRM1','001','2013-03-09','Dr. Silva'),('CRM2','002','2014-01-14','Dra. Souza');
INSERT INTO perfumaria_venda VALUES ('000004','0001',2,24.00),('000005','0002',1,0),('000006','0004',3,6.60);
INSERT INTO medicamento_receita_venda VALUES ('000003','0001','CRM1','001',1,2.80),('000002','0003','CRM2','002',1,0),('000001','0002',NULL,NULL,2,1.25);
`;

export const EMPRESA = `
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
`;

export const DATASETS = {
  farmacia: { nome: 'Farmácia', sql: FARMACIA, desc: '8 tabelas: fabricante, produto, medicamento, perfumaria, venda, receita_medica e as tabelas de itens vendidos.' },
  empresa:  { nome: 'Empresa', sql: EMPRESA, desc: '2 tabelas: departamento e empregado (6 empregados).' },
  vazio:    { nome: 'Vazio', sql: '', desc: 'Nenhuma tabela. Ideal para praticar CREATE TABLE.' },
};
