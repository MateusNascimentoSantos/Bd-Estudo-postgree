// Traduz códigos de erro do PostgreSQL (SQLSTATE) em dicas em português ligadas à matéria.
const T = {
  '42601': ['Erro de sintaxe', 'Confira vírgulas, parênteses, aspas simples retas (\') e a ordem das cláusulas. Atenção: aspas curvas copiadas dos slides causam este erro.'],
  '42P01': ['Tabela não existe', 'O nome da tabela está errado, ela ainda não foi criada, ou foi apagada. Veja a aba Tabelas para os nomes existentes.'],
  '42703': ['Coluna não existe', 'O nome da coluna está errado ou ela pertence a outra tabela. Em JOIN, use o alias (p.nome) para evitar ambiguidade.'],
  '42702': ['Coluna ambígua', 'Duas tabelas têm uma coluna com esse nome. Escreva tabela.coluna ou use alias.'],
  '42883': ['Função ou operador inexistente', 'Os tipos dos argumentos não casam com nenhuma função. Confira o nome, a quantidade e os tipos dos parâmetros.'],
  '42P07': ['Tabela já existe', 'Use outro nome, ou apague a antiga com DROP TABLE antes de recriar.'],
  '42710': ['Objeto já existe', 'Já existe uma restrição, trigger ou função com esse nome. Use CREATE OR REPLACE (funções) ou DROP antes.'],
  '42803': ['Erro de agrupamento (GROUP BY)', 'Toda coluna do SELECT que não está numa agregação precisa estar no GROUP BY. E agregação não pode ficar no WHERE (use HAVING).'],
  '42804': ['Tipos incompatíveis', 'O valor não combina com o tipo da coluna ou da comparação. Confira aspas e conversões.'],
  '42501': ['Permissão negada', 'O usuário não tem o privilégio necessário (GRANT).'],
  '23505': ['Violação de UNIQUE / chave primária', 'Já existe uma linha com esse valor em uma coluna que não aceita repetição.'],
  '23503': ['Violação de chave estrangeira', 'Ao inserir/atualizar: o valor referenciado não existe na tabela pai (insira o pai primeiro). Ao apagar: ainda existem filhos referenciando (apague os filhos antes, ou use ON DELETE CASCADE).'],
  '23502': ['Violação de NOT NULL', 'Uma coluna obrigatória ficou sem valor. Informe-a no INSERT ou defina um DEFAULT.'],
  '23514': ['Violação de CHECK', 'O valor não cumpre a regra da restrição CHECK da tabela.'],
  '23001': ['Violação de RESTRICT', 'A ação RESTRICT da chave estrangeira impede a operação enquanto houver filhos.'],
  '22P02': ['Texto inválido para o tipo', 'O valor não pode ser convertido para o tipo da coluna (ex.: texto onde se espera número ou data).'],
  '22001': ['Valor longo demais', 'O texto excede o tamanho do varchar(n) / char(n) da coluna.'],
  '22003': ['Número fora do intervalo', 'O valor não cabe no tipo (ex.: numeric(10,2) ou integer).'],
  '22012': ['Divisão por zero', ''],
  '25P02': ['Transação abortada', 'Um comando anterior da transação falhou. Dê ROLLBACK (ou ROLLBACK TO savepoint) antes de continuar.'],
  '2BP01': ['Há objetos dependentes', 'Outros objetos (FKs, views) dependem deste. Use DROP ... CASCADE, ou remova os dependentes antes.'],
  '0A000': ['Operação não suportada', 'No PostgreSQL, por exemplo, NOCHECK não existe: o equivalente é DISABLE TRIGGER ALL. Views com GROUP BY/JOIN não aceitam INSERT/UPDATE.'],
  '55000': ['Objeto em estado inadequado', 'Por exemplo, uma view não atualizável sendo alterada.'],
  'P0001': ['Exceção levantada pelo código (RAISE EXCEPTION)', 'Uma função ou trigger decidiu abortar. A mensagem é a que o programador escreveu.'],
  '42P16': ['Definição inválida', 'Confira a definição da tabela, por exemplo chave primária duplicada.'],
  '42830': ['Chave estrangeira sem chave referenciada', 'A coluna referenciada precisa ser PRIMARY KEY ou UNIQUE na tabela pai.'],
  '42P10': ['Coluna inválida na referência', 'A coluna citada não existe na tabela.'],
  '40P01': ['Deadlock', 'Duas transações esperam uma pela outra.'],
};
export function explainError(e) {
  const code = e && e.code;
  const t = T[code];
  return { code: code || '', titulo: t ? t[0] : 'Erro', dica: t ? t[1] : '', detail: e && e.detail, hint: e && e.hint, message: (e && e.message) || String(e) };
}
