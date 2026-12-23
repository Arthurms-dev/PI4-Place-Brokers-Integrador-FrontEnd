// Municípios de Pernambuco: recorte, porte e teto do imóvel nas Faixas 1 e 2.
// Fonte: Caixa, TABELA_MUNICIPIOS_VIGENCIA_01JAN2026.xlsx (185 municípios).
// regiaoMetropolitana: só a do Recife.
// recorte: A a D. porte: 1 (750 mil hab. ou mais), 2 (300 mil), 3 (100 mil), 4 (menos de 100 mil).

const DESTAQUES = [
  { nome: "Abreu e Lima", recorte: "B", porte: 3, teto: 240000, regiaoMetropolitana: true },
  { nome: "Araçoiaba", recorte: "B", porte: 4, teto: 225000, regiaoMetropolitana: true },
  { nome: "Cabo de Santo Agostinho", recorte: "B", porte: 3, teto: 240000, regiaoMetropolitana: true },
  { nome: "Camaragibe", recorte: "B", porte: 3, teto: 240000, regiaoMetropolitana: true },
  { nome: "Caruaru", recorte: "C", porte: 2, teto: 255000 },
  { nome: "Garanhuns", recorte: "C", porte: 3, teto: 235000 },
  { nome: "Goiana", recorte: "D", porte: 4, teto: 210000, regiaoMetropolitana: true },
  { nome: "Igarassu", recorte: "B", porte: 3, teto: 240000, regiaoMetropolitana: true },
  { nome: "Ipojuca", recorte: "B", porte: 3, teto: 240000, regiaoMetropolitana: true },
  { nome: "Ilha de Itamaracá", recorte: "B", porte: 4, teto: 225000, regiaoMetropolitana: true },
  { nome: "Itapissuma", recorte: "B", porte: 4, teto: 225000, regiaoMetropolitana: true },
  { nome: "Jaboatão dos Guararapes", recorte: "B", porte: 2, teto: 255000, regiaoMetropolitana: true },
  { nome: "Moreno", recorte: "B", porte: 4, teto: 225000, regiaoMetropolitana: true },
  { nome: "Olinda", recorte: "B", porte: 2, teto: 255000, regiaoMetropolitana: true },
  { nome: "Paudalho", recorte: "B", porte: 4, teto: 225000 },
  { nome: "Paulista", recorte: "B", porte: 2, teto: 255000, regiaoMetropolitana: true },
  { nome: "Petrolina", recorte: "C", porte: 2, teto: 255000 },
  { nome: "Recife", recorte: "B", porte: 1, teto: 270000, regiaoMetropolitana: true },
  { nome: "Santa Cruz do Capibaribe", recorte: "D", porte: 3, teto: 225000 },
  { nome: "São Lourenço da Mata", recorte: "B", porte: 3, teto: 240000, regiaoMetropolitana: true },
  { nome: "Vitória de Santo Antão", recorte: "D", porte: 3, teto: 225000 },
];

const DEMAIS = [
  "Afogados da Ingazeira", "Afrânio", "Agrestina", "Água Preta", "Águas Belas", "Alagoinha", "Aliança", "Altinho",
  "Amaraji", "Angelim", "Araripina", "Arcoverde", "Barra de Guabiraba", "Barreiros", "Belém de Maria",
  "Belém do São Francisco", "Belo Jardim", "Betânia", "Bezerros", "Bodocó", "Bom Conselho", "Bom Jardim", "Bonito",
  "Brejão", "Brejinho", "Brejo da Madre de Deus", "Buenos Aires", "Buíque", "Cabrobó", "Cachoeirinha", "Caetés",
  "Calçado", "Calumbi", "Camocim de São Félix", "Camutanga", "Canhotinho", "Capoeiras", "Carnaíba",
  "Carnaubeira da Penha", "Carpina", "Casinhas", "Catende", "Cedro", "Chã de Alegria", "Chã Grande", "Condado",
  "Correntes", "Cortês", "Cumaru", "Cupira", "Custódia", "Dormentes", "Escada", "Exu", "Feira Nova",
  "Fernando de Noronha", "Ferreiros", "Flores", "Floresta", "Frei Miguelinho", "Gameleira", "Glória do Goitá",
  "Granito", "Gravatá", "Iati", "Ibimirim", "Ibirajuba", "Iguaracy", "Inajá", "Ingazeira", "Ipubi",
  "Itacuruba", "Itaíba", "Itambé", "Itapetim", "Itaquitinga", "Jaqueira", "Jataúba", "Jatobá", "João Alfredo",
  "Joaquim Nabuco", "Jucati", "Jupi", "Jurema", "Lagoa do Carro", "Lagoa de Itaenga", "Lagoa do Ouro",
  "Lagoa dos Gatos", "Lagoa Grande", "Lajedo", "Limoeiro", "Macaparana", "Machados", "Manari", "Maraial",
  "Mirandiba", "Nazaré da Mata", "Orobó", "Orocó", "Ouricuri", "Palmares", "Palmeirina", "Panelas", "Paranatama",
  "Parnamirim", "Passira", "Pedra", "Pesqueira", "Petrolândia", "Poção", "Pombos", "Primavera", "Quipapá", "Quixaba",
  "Riacho das Almas", "Ribeirão", "Rio Formoso", "Sairé", "Salgadinho", "Salgueiro", "Saloá", "Sanharó",
  "Santa Cruz", "Santa Cruz da Baixa Verde", "Santa Filomena", "Santa Maria da Boa Vista", "Santa Maria do Cambucá",
  "Santa Terezinha", "São Benedito do Sul", "São Bento do Una", "São Caitano", "São João", "São Joaquim do Monte",
  "São José da Coroa Grande", "São José do Belmonte", "São José do Egito", "São Vicente Férrer", "Serra Talhada",
  "Serrita", "Sertânia", "Sirinhaém", "Moreilândia", "Solidão", "Surubim", "Tabira", "Tacaimbó", "Tacaratu",
  "Tamandaré", "Taquaritinga do Norte", "Terezinha", "Terra Nova", "Timbaúba", "Toritama", "Tracunhaém", "Trindade",
  "Triunfo", "Tupanatinga", "Tuparetama", "Venturosa", "Verdejante", "Vertente do Lério", "Vertentes", "Vicência",
  "Xexéu",
];

export const MUNICIPIOS_PE = [
  ...DESTAQUES,
  ...DEMAIS.map((nome) => ({ nome, recorte: "D", porte: 4, teto: 210000 })),
].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));

export const buscarMunicipio = (nome) => MUNICIPIOS_PE.find((m) => m.nome === nome) ?? null;
