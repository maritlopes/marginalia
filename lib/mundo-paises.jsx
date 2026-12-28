// lib/mundo-paises.jsx — O MUNDO EM LIVROS: países, continentes e autores.
//
// Regra da dona (19/12/2026): o país do livro é o PAÍS DA VOZ — a
// nacionalidade de quem escreveu, não o lugar onde a história se passa
// ("Um Conto de Duas Cidades fala da França, mas é a voz de Dickens").
//
// Três camadas, nesta ordem (a primeira que responder vence):
//   1. book.country — o que ela escreveu em Editar livro (sempre vence);
//   2. AUTOR_PAIS   — dicionário abaixo (autores da biblioteca dela);
//   3. Nobel        — window.nobelForAuthor (país do laureado).
// Livro sem país não some: aparece em "Sem país" no globo, para ela marcar.
//
// Autor novo na biblioteca? Acrescentar em AUTOR_PAIS (chave = nome como
// está no livro; a busca ignora acentos e caixa). Na dúvida entre dois
// países, vale o país com que o autor é identificado como voz literária.

// ── Países: [código ISO numérico (o do mapa), nome, continente] ──────────
// 193 da ONU + Vaticano + Palestina = 195 (o "mundo inteiro" do placar).
// Taiwan e Kosovo também acendem, mas não entram na conta dos 195.
const MUNDO_CONTINENTES = ['África', 'América do Sul', 'América do Norte', 'Europa', 'Ásia', 'Oceania'];
const AF = 'África', AS = 'América do Sul', AN = 'América do Norte', EU = 'Europa', ASI = 'Ásia', OC = 'Oceania';
const MUNDO_PAISES = [
  // África (54)
  ['012', 'Argélia', AF], ['024', 'Angola', AF], ['204', 'Benin', AF], ['072', 'Botsuana', AF],
  ['854', 'Burkina Faso', AF], ['108', 'Burundi', AF], ['132', 'Cabo Verde', AF], ['120', 'Camarões', AF],
  ['140', 'República Centro-Africana', AF], ['148', 'Chade', AF], ['174', 'Comores', AF], ['178', 'Congo', AF],
  ['180', 'República Democrática do Congo', AF], ['384', 'Costa do Marfim', AF], ['262', 'Djibuti', AF],
  ['818', 'Egito', AF], ['226', 'Guiné Equatorial', AF], ['232', 'Eritreia', AF], ['748', 'Essuatíni', AF],
  ['231', 'Etiópia', AF], ['266', 'Gabão', AF], ['270', 'Gâmbia', AF], ['288', 'Gana', AF], ['324', 'Guiné', AF],
  ['624', 'Guiné-Bissau', AF], ['404', 'Quênia', AF], ['426', 'Lesoto', AF], ['430', 'Libéria', AF],
  ['434', 'Líbia', AF], ['450', 'Madagascar', AF], ['454', 'Malaui', AF], ['466', 'Mali', AF],
  ['478', 'Mauritânia', AF], ['480', 'Maurício', AF], ['504', 'Marrocos', AF], ['508', 'Moçambique', AF],
  ['516', 'Namíbia', AF], ['562', 'Níger', AF], ['566', 'Nigéria', AF], ['646', 'Ruanda', AF],
  ['678', 'São Tomé e Príncipe', AF], ['686', 'Senegal', AF], ['690', 'Seicheles', AF], ['694', 'Serra Leoa', AF],
  ['706', 'Somália', AF], ['710', 'África do Sul', AF], ['728', 'Sudão do Sul', AF], ['729', 'Sudão', AF],
  ['834', 'Tanzânia', AF], ['768', 'Togo', AF], ['788', 'Tunísia', AF], ['800', 'Uganda', AF],
  ['894', 'Zâmbia', AF], ['716', 'Zimbábue', AF],
  // América do Sul (12)
  ['032', 'Argentina', AS], ['068', 'Bolívia', AS], ['076', 'Brasil', AS], ['152', 'Chile', AS],
  ['170', 'Colômbia', AS], ['218', 'Equador', AS], ['328', 'Guiana', AS], ['600', 'Paraguai', AS],
  ['604', 'Peru', AS], ['740', 'Suriname', AS], ['858', 'Uruguai', AS], ['862', 'Venezuela', AS],
  // América do Norte, Central e Caribe (23)
  ['028', 'Antígua e Barbuda', AN], ['044', 'Bahamas', AN], ['052', 'Barbados', AN], ['084', 'Belize', AN],
  ['124', 'Canadá', AN], ['188', 'Costa Rica', AN], ['192', 'Cuba', AN], ['212', 'Dominica', AN],
  ['214', 'República Dominicana', AN], ['222', 'El Salvador', AN], ['308', 'Granada', AN],
  ['320', 'Guatemala', AN], ['332', 'Haiti', AN], ['340', 'Honduras', AN], ['388', 'Jamaica', AN],
  ['484', 'México', AN], ['558', 'Nicarágua', AN], ['591', 'Panamá', AN], ['659', 'São Cristóvão e Névis', AN],
  ['662', 'Santa Lúcia', AN], ['670', 'São Vicente e Granadinas', AN], ['780', 'Trinidad e Tobago', AN],
  ['840', 'Estados Unidos', AN],
  // Europa (46, com o Vaticano)
  ['008', 'Albânia', EU], ['020', 'Andorra', EU], ['040', 'Áustria', EU], ['112', 'Belarus', EU],
  ['056', 'Bélgica', EU], ['070', 'Bósnia e Herzegovina', EU], ['100', 'Bulgária', EU], ['191', 'Croácia', EU],
  ['203', 'Tchéquia', EU], ['208', 'Dinamarca', EU], ['233', 'Estônia', EU], ['246', 'Finlândia', EU],
  ['250', 'França', EU], ['276', 'Alemanha', EU], ['300', 'Grécia', EU], ['348', 'Hungria', EU],
  ['352', 'Islândia', EU], ['372', 'Irlanda', EU], ['380', 'Itália', EU], ['428', 'Letônia', EU],
  ['438', 'Liechtenstein', EU], ['440', 'Lituânia', EU], ['442', 'Luxemburgo', EU], ['470', 'Malta', EU],
  ['498', 'Moldávia', EU], ['492', 'Mônaco', EU], ['499', 'Montenegro', EU], ['528', 'Países Baixos', EU],
  ['807', 'Macedônia do Norte', EU], ['578', 'Noruega', EU], ['616', 'Polônia', EU], ['620', 'Portugal', EU],
  ['642', 'Romênia', EU], ['643', 'Rússia', EU], ['674', 'San Marino', EU], ['688', 'Sérvia', EU],
  ['703', 'Eslováquia', EU], ['705', 'Eslovênia', EU], ['724', 'Espanha', EU], ['752', 'Suécia', EU],
  ['756', 'Suíça', EU], ['804', 'Ucrânia', EU], ['826', 'Reino Unido', EU], ['336', 'Vaticano', EU],
  ['196', 'Chipre', EU],
  // Ásia (48, com a Palestina)
  ['004', 'Afeganistão', ASI], ['051', 'Armênia', ASI], ['031', 'Azerbaijão', ASI], ['048', 'Bahrein', ASI],
  ['050', 'Bangladesh', ASI], ['064', 'Butão', ASI], ['096', 'Brunei', ASI], ['116', 'Camboja', ASI],
  ['156', 'China', ASI], ['268', 'Geórgia', ASI], ['356', 'Índia', ASI], ['360', 'Indonésia', ASI],
  ['364', 'Irã', ASI], ['368', 'Iraque', ASI], ['376', 'Israel', ASI], ['392', 'Japão', ASI],
  ['400', 'Jordânia', ASI], ['398', 'Cazaquistão', ASI], ['414', 'Kuwait', ASI], ['417', 'Quirguistão', ASI],
  ['418', 'Laos', ASI], ['422', 'Líbano', ASI], ['458', 'Malásia', ASI], ['462', 'Maldivas', ASI],
  ['496', 'Mongólia', ASI], ['104', 'Mianmar', ASI], ['524', 'Nepal', ASI], ['408', 'Coreia do Norte', ASI],
  ['512', 'Omã', ASI], ['586', 'Paquistão', ASI], ['275', 'Palestina', ASI], ['608', 'Filipinas', ASI],
  ['634', 'Catar', ASI], ['682', 'Arábia Saudita', ASI], ['702', 'Singapura', ASI], ['410', 'Coreia do Sul', ASI],
  ['144', 'Sri Lanka', ASI], ['760', 'Síria', ASI], ['762', 'Tajiquistão', ASI], ['764', 'Tailândia', ASI],
  ['626', 'Timor-Leste', ASI], ['792', 'Turquia', ASI], ['795', 'Turcomenistão', ASI],
  ['784', 'Emirados Árabes Unidos', ASI], ['860', 'Uzbequistão', ASI], ['704', 'Vietnã', ASI], ['887', 'Iêmen', ASI],
  // Oceania (14)
  ['036', 'Austrália', OC], ['242', 'Fiji', OC], ['296', 'Kiribati', OC], ['584', 'Ilhas Marshall', OC],
  ['583', 'Micronésia', OC], ['520', 'Nauru', OC], ['554', 'Nova Zelândia', OC], ['585', 'Palau', OC],
  ['598', 'Papua-Nova Guiné', OC], ['882', 'Samoa', OC], ['090', 'Ilhas Salomão', OC], ['776', 'Tonga', OC],
  ['798', 'Tuvalu', OC], ['548', 'Vanuatu', OC],
];
// acendem no mapa, mas ficam fora dos 195
const MUNDO_EXTRAS = [['158', 'Taiwan', ASI], ['KOS', 'Kosovo', EU]];

// Outros nomes que chegam (Nobel, digitação, nomes históricos) → nome da tabela.
// Estados que não existem mais apontam para o herdeiro da voz no mapa de hoje.
const MUNDO_ALIASES = {
  'eua': 'Estados Unidos', 'estados unidos da america': 'Estados Unidos', 'usa': 'Estados Unidos',
  'inglaterra': 'Reino Unido', 'escocia': 'Reino Unido', 'pais de gales': 'Reino Unido', 'gra-bretanha': 'Reino Unido',
  'gra bretanha': 'Reino Unido', 'irlanda do norte': 'Reino Unido',
  'holanda': 'Países Baixos', 'republica tcheca': 'Tchéquia', 'chequia': 'Tchéquia', 'tchecoslovaquia': 'Tchéquia',
  'bielorrussia': 'Belarus', 'urss': 'Rússia', 'uniao sovietica': 'Rússia', 'imperio russo': 'Rússia',
  'iugoslavia': 'Sérvia', 'macedonia': 'Macedônia do Norte', 'persia': 'Irã', 'birmania': 'Mianmar',
  'grecia antiga': 'Grécia', 'roma antiga': 'Itália', 'roma': 'Itália', 'prussia': 'Alemanha',
  'austria-hungria': 'Áustria', 'santa lucia': 'Santa Lúcia', 'suazilandia': 'Essuatíni',
  'vietna': 'Vietnã', 'vietname': 'Vietnã', 'ira': 'Irã', 'coreia': 'Coreia do Sul',
  'congo-kinshasa': 'República Democrática do Congo', 'rdc': 'República Democrática do Congo',
  'mocambique': 'Moçambique', 'zimbabue': 'Zimbábue', 'quenia': 'Quênia', 'malawi': 'Malaui',
  'botswana': 'Botsuana', 'catar': 'Catar', 'qatar': 'Catar',
};

// ── Autor → país (a voz). Autores da biblioteca dela em 19/12/2026. ──────
// Obras coletivas valem pelo primeiro nome; organizadores e não-literatura
// também contam (o livro lido acende o país do mesmo jeito).
const AUTOR_PAIS = {
  // Brasil
  'Adélia Prado': 'Brasil', 'Ana Maria Gonçalves': 'Brasil', 'Ana Paula Maia': 'Brasil', 'Andréa del Fuego': 'Brasil',
  'Antônio Geraldo da Cunha': 'Brasil', 'Aracy A. Amaral': 'Brasil', 'Ariano Suassuna': 'Brasil', 'Autran Dourado': 'Brasil',
  'Aydano Roriz': 'Brasil', 'Bartolomeu Campos de Queirós': 'Brasil', 'Bernardo Carvalho': 'Brasil',
  'Bethânia Pires Amaro': 'Brasil', 'Biagio Grangeon Cersosimo': 'Brasil', 'Brazil. Ministério do Desenvolvimento Social e Combate à Fome': 'Brasil', 'Alfred E. Taylor': 'Reino Unido',
  'Bruno Barretto Gomide (org.)': 'Brasil', 'Caetano Galindo': 'Brasil', 'Caetano W. Galindo': 'Brasil',
  'Carlos Drummond de Andrade': 'Brasil', 'Carolina Maria de Jesus': 'Brasil', 'Cecília Meireles': 'Brasil',
  'Christian Dunker': 'Brasil', 'Clarice Lispector': 'Brasil', 'Conceição Evaristo': 'Brasil',
  'Contardo Calligaris': 'Brasil', 'Cora Coralina': 'Brasil', 'Davi Arrigucci Jr.': 'Brasil',
  'Diogo Mainardi': 'Brasil', 'Dirce Waltrick do Amarante': 'Brasil', 'Dora Freind': 'Brasil',
  'Eduardo Giannetti': 'Brasil', 'Eliana Alves Cruz': 'Brasil', 'Fábio Moon e Gabriel Bá': 'Brasil',
  'Fayga Ostrower': 'Brasil', 'Fernando Morais': 'Brasil', 'Gaspari': 'Brasil', 'Geovani Martins': 'Brasil',
  'Giuliana Ragusa': 'Brasil', 'Graciliano Ramos': 'Brasil', 'Italo Moriconi': 'Brasil',
  'Itamar Vieira Junior': 'Brasil', 'J. P. Cuenca': 'Brasil', 'Jeferson Tenório': 'Brasil', 'Jessé Souza': 'Brasil',
  'João Doederlein': 'Brasil', 'João Guimarães Rosa': 'Brasil', 'João Ubaldo Ribeiro': 'Brasil', 'Jorge Amado': 'Brasil',
  'Jorge de Lima': 'Brasil', 'José Falero': 'Brasil', 'José J. Veiga': 'Brasil', 'Julia Dantas': 'Brasil',
  'Júlia Lopes de Almeida': 'Brasil', 'Júlio Pimentel Pinto': 'Brasil', 'Junito de Souza Brandão': 'Brasil',
  'Leandro Karnal': 'Brasil', 'Leonencio Nossa': 'Brasil', 'Lilian Sais': 'Brasil', 'Lima Barreto': 'Brasil',
  'Luana Chnaiderman': 'Brasil', 'Machado de Assis': 'Brasil', 'Manuel Bandeira': 'Brasil', 'Mar Becker': 'Brasil',
  'Marcus Vinícius Mazzari': 'Brasil', 'Maria Valéria Rezende': 'Brasil', 'Mariana Salomão Carrara': 'Brasil',
  'Marilene Felinto': 'Brasil', 'Marília Garcia': 'Brasil', 'Mario Quintana': 'Brasil', 'Milton Hatoum': 'Brasil',
  'Miriam Leitão': 'Brasil', 'Nilton Bonder': 'Brasil', 'Olavo Bilac': 'Brasil', 'Olavo de Carvalho': 'Brasil',
  'Osman Lins': 'Brasil', 'Paula Sibilia': 'Argentina', 'Paulliny Tort': 'Brasil', 'Paulo Salles': 'Brasil',
  'Pedro Süssekind': 'Brasil', 'Rachel de Queiroz': 'Brasil', 'Raul Pompeia': 'Brasil', 'Reginaldo Prandi': 'Brasil',
  'Renan Silva': 'Brasil', 'Ricardo Lísias': 'Brasil', 'Roberto Machado': 'Brasil',
  'Rose Marie Muraro e Leonardo Boff': 'Brasil', 'Rubem Alves': 'Brasil', 'Ruth Guimarães': 'Brasil',
  'Ruy Castro': 'Brasil', 'Silvana Tavano': 'Brasil', 'Socorro Acioli': 'Brasil', 'Thiago de Mello': 'Brasil',
  'Trudruá Dorrico': 'Brasil', 'Verenilde Santos Pereira': 'Brasil', 'Vinicius de Moraes': 'Brasil',
  'Waldomiro J. Silva Filho': 'Brasil', 'Arlete Cavaliere (org.)': 'Brasil', 'Jorge Schwartz (org.)': 'Brasil',
  // Portugal
  'Adília Lopes': 'Portugal', 'Afonso Cruz': 'Portugal', 'Camões, Cesário Verde, Sá-Carneiro, Florbela Espanca e Pessoa': 'Portugal',
  'Fernando Pessoa': 'Portugal', 'Gonçalo M. Tavares': 'Portugal', 'José Carlos Reis': 'Portugal',
  'José Luís Peixoto': 'Portugal', 'José Rodrigues dos Santos': 'Portugal', 'José Saramago': 'Portugal',
  'Lídia Jorge': 'Portugal', 'Luís de Camões': 'Portugal', 'Rui Tavares': 'Portugal', 'Valter Hugo Mãe': 'Portugal',
  'Djaimilia Pereira de Almeida': 'Portugal',
  // África lusófona
  'José Eduardo Agualusa': 'Angola', 'Mia Couto': 'Moçambique',
  // Argentina, Chile, Uruguai e vizinhos
  'Adolfo Bioy Casares': 'Argentina', 'Alberto Manguel': 'Argentina', 'César Aira': 'Argentina',
  'Claudia Piñeiro': 'Argentina', 'Gabriela Cabezón Cámara': 'Argentina', 'Jorge Luis Borges': 'Argentina',
  'Julio Cortázar': 'Argentina', 'Mariana Enríquez': 'Argentina', 'Pedro Mairal': 'Argentina',
  'Samanta Schweblin': 'Argentina', 'Silvina Ocampo e Adolfo Bioy Casares': 'Argentina',
  'Alejandro Zambra': 'Chile', 'Gabriela Mistral': 'Chile', 'José Donoso': 'Chile', 'María José Ferrada': 'Chile',
  'Pablo Neruda': 'Chile', 'Raúl Zurita': 'Chile', 'Roberto Bolaño': 'Chile',
  'Eduardo Galeano': 'Uruguai', 'Fernanda Trías': 'Uruguai', 'Mario Benedetti': 'Uruguai',
  'Lincoln Maiztegui Casas': 'Uruguai', 
  'Gabriel García Márquez': 'Colômbia', 'Laura Restrepo': 'Colômbia', 'Pilar Quintana': 'Colômbia',
  'Mario Vargas Llosa': 'Peru', 'Teresa de la Parra': 'Venezuela', 'Mónica Ojeda': 'Equador',
  // México, Caribe, América Central
  'Carlos Fuentes': 'México', 'Cristina Rivera Garza': 'México', 'Elena Poniatowska': 'México',
  'José Emilio Pacheco': 'México', 'Juan Rulfo': 'México', 'Martha Robles': 'México', 'Valeria Luiselli': 'México',
  'Guillermo Cabrera Infante': 'Cuba', 'José Lezama Lima': 'Cuba', 'Leonardo Padura': 'Cuba',
  'Dany Laferrière': 'Haiti', 'Lyonel Trouillot': 'Haiti', 'Jamaica Kincaid': 'Antígua e Barbuda',
  'Miguel Ángel Asturias': 'Guatemala', 'Eduardo Halfon': 'Guatemala',
  // Estados Unidos
  'Alice Walker': 'Estados Unidos', 'Allen Levi': 'Estados Unidos', 'Ann Petry': 'Estados Unidos',
  'Anthony Doerr': 'Estados Unidos', 'Barbara Kingsolver': 'Estados Unidos', 'Carson McCullers': 'Estados Unidos',
  'Charlotte Perkins Gilman': 'Estados Unidos', 'Clarissa Pinkola Estés': 'Estados Unidos', 'Colson Whitehead': 'Estados Unidos',
  'Cormac McCarthy': 'Estados Unidos', 'Dan Harris': 'Estados Unidos', 'Daniel Kahneman, Olivier Sibony e Cass R. Sunstein': 'Estados Unidos',
  'Daniel Klein': 'Estados Unidos', 'Darrin M. McMahon': 'Estados Unidos', 'David Foster Wallace': 'Estados Unidos',
  'Edgar Allan Poe': 'Estados Unidos', 'Edwin Frank': 'Estados Unidos', 'Elizabeth Bishop': 'Estados Unidos',
  'Emily Dickinson': 'Estados Unidos', 'Ernest Hemingway': 'Estados Unidos', 'F. Scott Fitzgerald': 'Estados Unidos',
  'Gay Talese': 'Estados Unidos', 'Gertrude Stein': 'Estados Unidos', 'Harold Bloom': 'Estados Unidos',
  'Harold C. Schonberg': 'Estados Unidos', 'Henry David Thoreau': 'Estados Unidos', 'Henry James': 'Estados Unidos',
  'Henry James e Robert Louis Stevenson': 'Estados Unidos', 'Herman Melville': 'Estados Unidos',
  'Irvin D. Yalom': 'Estados Unidos', 'Jabari Asim': 'Estados Unidos', 'James A. Connor': 'Estados Unidos',
  'James Geary': 'Estados Unidos', 'James Hollis': 'Estados Unidos', 'Jeannette Walls': 'Estados Unidos',
  'Jennifer E. Smith': 'Estados Unidos', 'Jennifer Egan': 'Estados Unidos', 'Jesmyn Ward': 'Estados Unidos',
  'Jhumpa Lahiri': 'Estados Unidos', 'John Steinbeck': 'Estados Unidos', 'John Williams': 'Estados Unidos',
  'Jon Kabat-Zinn': 'Estados Unidos', 'Joseph Heller': 'Estados Unidos', 'Julie Clark': 'Estados Unidos',
  'Kate Chopin': 'Estados Unidos', 'Katie Kitamura': 'Estados Unidos', 'Kristin Neff e Christopher Germer': 'Estados Unidos',
  'L. Frank Baum': 'Estados Unidos', 'Lou Marinoff': 'Canadá', 'Louise Meriwether': 'Estados Unidos',
  'Lydia Davis': 'Estados Unidos', 'Madeline Miller': 'Estados Unidos', 'Mark Twain': 'Estados Unidos',
  'Mark Z. Danielewski': 'Estados Unidos', 'Mary Lynn Bracht': 'Estados Unidos', 'Mary Oliver': 'Estados Unidos',
  'Matthew Pearl': 'Estados Unidos', 'Max Fisher': 'Estados Unidos', 'Michael Moore': 'Estados Unidos',
  'Michelle Zauner': 'Estados Unidos', 'Min Jin Lee': 'Estados Unidos', 'Nate DiMeo': 'Estados Unidos',
  'Nathaniel Hawthorne': 'Estados Unidos', 'Patrick Dennis': 'Estados Unidos', 'Patti Smith': 'Estados Unidos',
  'Paul Auster': 'Estados Unidos', 'Percival Everett': 'Estados Unidos', 'Philip Roth': 'Estados Unidos',
  'Rachel M. Harper': 'Estados Unidos', 'Ralph Waldo Emerson': 'Estados Unidos', 'Ray Bradbury': 'Estados Unidos',
  'Richard Tarnas': 'Estados Unidos', 'Robert Berwick e Noam Chomsky': 'Estados Unidos', 'Robert Darnton': 'Estados Unidos',
  'Ruth Ozeki': 'Estados Unidos', 'Ryan Holiday e Stephen Hanselman': 'Estados Unidos', 'Sara Gruen': 'Canadá',
  'Saul Bellow': 'Estados Unidos', 'Shirley Jackson': 'Estados Unidos', 'Shoshana Zuboff': 'Estados Unidos',
  'Sigrid Nunez': 'Estados Unidos', 'Steven Pinker': 'Estados Unidos', 'Steven Pressfield': 'Estados Unidos',
  'Sylvia Plath': 'Estados Unidos', 'T. S. Eliot': 'Reino Unido', 'T.S. Eliot': 'Reino Unido',
  'Tara M. Stringfellow': 'Estados Unidos', 'Thomas L. Friedman': 'Estados Unidos', 'Thomas Pynchon': 'Estados Unidos',
  'Toni Morrison': 'Estados Unidos', 'Ursula K. Le Guin': 'Estados Unidos', 'Virginia Evans': 'Estados Unidos',
  'Walt Whitman': 'Estados Unidos', 'Walter Isaacson': 'Estados Unidos', 'Will Durant': 'Estados Unidos',
  'William Faulkner': 'Estados Unidos', 'William T. Vollmann': 'Estados Unidos', 'Woody Allen': 'Estados Unidos',
  'Ed Yong': 'Reino Unido', 'Leonard Mlodinow': 'Estados Unidos', 'Darrin McMahon': 'Estados Unidos',
  'Abraham Verghese': 'Estados Unidos', 'Azar Nafisi': 'Irã', 'Sarah Emily Miano': 'Estados Unidos',
  'Carl E. Schorske': 'Estados Unidos', 'Edwin Williamson': 'Reino Unido', 'Nassim Nicholas Taleb': 'Líbano',
  // Canadá
  'Alice Munro': 'Canadá', 'Anne Carson': 'Canadá', 'Annabel Lyon': 'Canadá', 'Yann Martel': 'Canadá',
  'Mary Beard': 'Reino Unido', 'Rupi Kaur': 'Canadá', 'Sarah Bernstein': 'Canadá',
  // Reino Unido
  'A. C. Grayling': 'Reino Unido', 'Alain de Botton': 'Reino Unido', 'Aldous Huxley': 'Reino Unido',
  'Ann Quin': 'Reino Unido', 'Arnold Bennett': 'Reino Unido', 'Bertrand Russell': 'Reino Unido',
  'Bram Stoker': 'Irlanda', 'C. S. Lewis': 'Reino Unido', 'Charles Dickens': 'Reino Unido', 'Charlie Mackesy': 'Reino Unido',
  'Charlotte Brontë': 'Reino Unido', 'Christopher Marlowe': 'Reino Unido', 'D. W. Winnicott': 'Reino Unido',
  'Daniel Defoe': 'Reino Unido', 'David George Ritchie': 'Reino Unido', 'David Lodge': 'Reino Unido',
  'David Papineau': 'Reino Unido', 'Doris Lessing': 'Reino Unido', 'E. R. Eddison': 'Reino Unido',
  'Emily Brontë': 'Reino Unido', 'G. K. Chesterton': 'Reino Unido', 'George Eliot': 'Reino Unido',
  'George Orwell': 'Reino Unido', 'Hilary Mantel': 'Reino Unido', 'Ian McEwan': 'Reino Unido', 'James Bridle': 'Reino Unido',
  'Jane Austen': 'Reino Unido', 'John Gray': 'Reino Unido', 'John Milton': 'Reino Unido', 'John Stuart Mill': 'Reino Unido',
  'Julian Barnes': 'Reino Unido', 'Kazuo Ishiguro': 'Reino Unido', 'Ken Follett': 'Reino Unido', 'Lord Byron': 'Reino Unido',
  'M.J. Hyland': 'Irlanda', 'Maggie O\'Farrell': 'Reino Unido', 'Neil Davidson': 'Reino Unido',
  'Nigel Warburton': 'Reino Unido', 'Paul Strathern': 'Reino Unido', 'Peter Burke': 'Reino Unido', 'Prue Shaw': 'Reino Unido',
  'R. J. Hollingdale': 'Reino Unido', 'Rachel Cusk': 'Reino Unido', 'Richard Dawkins': 'Reino Unido',
  'Robert Graves': 'Reino Unido', 'Robert Louis Stevenson': 'Reino Unido', 'Samantha Harvey': 'Reino Unido',
  'Sebastian Faulks': 'Reino Unido', 'Stephen Farthing': 'Reino Unido', 'Stephen Hawking': 'Reino Unido',
  'Sue Prideaux': 'Reino Unido', 'Susanna Clarke': 'Reino Unido', 'Terry Eagleton': 'Reino Unido',
  'Thomas Bulfinch': 'Estados Unidos', 'Thomas Malory': 'Reino Unido', 'Virginia Woolf': 'Reino Unido',
  'William Golding': 'Reino Unido', 'William Shakespeare': 'Reino Unido', 'Zadie Smith': 'Reino Unido',
  'Martin Gayford': 'Reino Unido', 'Eric Karpeles': 'Estados Unidos', 'Modris Eksteins': 'Canadá',
  'Mohsin Hamid': 'Paquistão', 'Kamila Shamsie': 'Paquistão', 'Branko Milanović': 'Sérvia',
  // Irlanda
  'James Joyce': 'Irlanda', 'John Banville': 'Irlanda', 'Jonathan Swift': 'Irlanda', 'Oscar Wilde': 'Irlanda',
  'Samuel Beckett': 'Irlanda', 'W. B. Yeats': 'Irlanda', 'W.B. Yeats': 'Irlanda',
  // França
  'A.-D. Sertillanges': 'França', 'Alain Corbin e Hervé Mazurel': 'França', 'Albert Camus': 'França',
  'Alexandre Dumas': 'França', 'Anatole France': 'França', 'André Comte-Sponville': 'França',
  'André Comte-Sponville e Luc Ferry': 'França', 'André Comte-Sponville, Jean Delumeau e Arlette Farge': 'França',
  'André Gide': 'França', 'Annie Ernaux': 'França', 'Antoine de Saint-Exupéry': 'França',
  'Arkan Simaan e Joëlle Fontaine': 'França', 'Catherine Clément': 'França', 'Charles Baudelaire': 'França',
  'Charles Pépin': 'França', 'Choderlos de Laclos': 'França', 'Christian Jambet': 'França', 'Claude Simon': 'França',
  'Clodius Piat': 'França', 'Denis Huisman': 'França', 'Edgar Morin': 'França', 'Élisabeth Roudinesco': 'França',
  'Émile Ajar (Romain Gary)': 'França', 'Émile Faguet': 'França', 'Émile Zola': 'França', 'Emmanuel Carrère': 'França',
  'François Mauriac': 'França', 'François Reynaert': 'França', 'Françoise Sagan': 'França', 'Frédéric Lenoir': 'França',
  'Gaston Bachelard': 'França', 'George Sand': 'França', 'Georges Minois': 'França', 'Georges Perec': 'França',
  'Gilles Deleuze': 'França', 'Gustave Flaubert': 'França', 'Henri Bergson': 'França', 'Hippolyte Taine': 'França',
  'Honoré de Balzac': 'França', 'Jean-Claude Carrière': 'França', 'Jean-François Pradeau': 'França',
  'Jean-Jacques Rousseau': 'Suíça', 'Jean-Paul Sartre': 'França', 'Jules Payot': 'França', 'Júlio Verne': 'França',
  'La Rochefoucauld': 'França', 'Leïla Slimani': 'Marrocos', 'Louis Bériot': 'França', 'Luc Ferry': 'França',
  'Luc Ferry e Claude Capelier': 'França', 'Madame de La Fayette': 'França', 'Marcel Conche': 'França',
  'Marcel Proust': 'França', 'Marguerite Duras': 'França', 'Marguerite Yourcenar': 'França',
  'Michel de Montaigne': 'França', 'Michel Houellebecq': 'França', 'Monique Canto-Sperber (org.)': 'França',
  'Muriel Barbery': 'França', 'Neige Sinno': 'França', 'Panayotis Pascot': 'França', 'Pascal Bruckner': 'França',
  'Pascal Quignard': 'França', 'Patrick Modiano': 'França', 'Paul Valéry': 'França', 'Philippe Claudel': 'França',
  'René Girard': 'França', 'Roger-Pol Droit': 'França', 'Simone Weil': 'França', 'Stendhal': 'França',
  'Sully Prudhomme': 'França', 'Thomas Schlesser': 'França', 'Valérie Perrin': 'França', 'Victor Hugo': 'França',
  'Vincent Delecroix': 'França', 'Voltaire': 'França', 'Pierre Grimal': 'França', 'Jonathan Littell': 'França',
  'Joël Dicker': 'Suíça', 'Philippe van den Bosch': 'Bélgica', 'Christoph Helferich': 'Alemanha',
  // Bélgica, Suíça, Países Baixos
  'Amélie Nothomb': 'Bélgica', 'Jacqueline Harpman': 'Bélgica', 'Cees Nooteboom': 'Países Baixos',
  'Pascal Mercier': 'Suíça', 'Nelio Biedermann': 'Suíça',
  // Alemanha
  'Alfred Döblin': 'Alemanha', 'Arthur Schopenhauer': 'Alemanha', 'Christopher Dell': 'Reino Unido',
  'Erich Auerbach': 'Alemanha', 'Friedrich Nietzsche': 'Alemanha', 'Friedrich Schlegel': 'Alemanha',
  'Günter Grass': 'Alemanha', 'Hannah Arendt': 'Alemanha', 'Heinrich Böll': 'Alemanha', 'Hermann Hesse': 'Alemanha',
  'Herta Müller': 'Alemanha', 'Jenny Erpenbeck': 'Alemanha', 'Johann Wolfgang von Goethe': 'Alemanha',
  'Klaus Mann': 'Alemanha', 'Manfred Lurker': 'Alemanha', 'Martin Heidegger': 'Alemanha', 'Ricarda Huch': 'Alemanha',
  'Thomas Mann': 'Alemanha', 'W. G. Sebald': 'Alemanha', 'Walter Benjamin': 'Alemanha', 'Wolf Erlbruch': 'Alemanha',
  'Byung-Chul Han': 'Coreia do Sul', 'Erol Anar': 'Turquia',
  // Áustria
  'Elfriede Jelinek': 'Áustria', 'Marlen Haushofer': 'Áustria', 'Peter Handke': 'Áustria', 'Rainer Maria Rilke': 'Áustria',
  'Robert Musil': 'Áustria', 'Stefan Zweig': 'Áustria', 'Thomas Bernhard': 'Áustria', 'Viktor Frankl': 'Áustria',
  // Europa central e do leste
  'Franz Kafka': 'Tchéquia', 'Bohumil Hrabal': 'Tchéquia', 'Milan Kundera': 'Tchéquia',
  'Ágota Kristóf': 'Hungria', 'Imre Kertész': 'Hungria', 'László Krasznahorkai': 'Hungria', 'Péter Nadas': 'Hungria',
  'Sándor Márai': 'Hungria',
  'Olga Tokarczuk': 'Polônia', 'Wisława Szymborska': 'Polônia', 'Zygmunt Bauman': 'Polônia',
  'Zygmunt Bauman e Riccardo Mazzeo': 'Polônia', 'Joseph Conrad': 'Polônia', 'Tomasz Jedrowski': 'Polônia',
  'Mircea Cărtărescu': 'Romênia', 'Gueorgui Gospodinov': 'Bulgária', 'Rene Karabash': 'Bulgária',
  'Elias Canetti': 'Bulgária', 'Ivo Andrić': 'Bósnia e Herzegovina', 'Ismail Kadaré': 'Albânia',
  'Tatiana Țîbuleac': 'Moldávia', 'Svetlana Alexievich': 'Belarus', 'Andrei Kurkov': 'Ucrânia',
  // Rússia
  'Aleksandr Soljenítsin': 'Rússia', 'Aleksandr Solzhenitsyn': 'Rússia', 'Alexandr Púchkin': 'Rússia',
  'Alexandra Popoff': 'Rússia', 'Andrei Platónov': 'Rússia', 'Andrei Platônov': 'Rússia', 'Anna Starobínets': 'Rússia',
  'Anton Tchékhov': 'Rússia', 'Boris Pasternak': 'Rússia', 'Fiódor Dostoiévski': 'Rússia', 'Ivan Gontcharov': 'Rússia',
  'Ivan Turguêniev': 'Rússia', 'Liev Tolstói': 'Rússia', 'Liev Tolstói e Sófia Tolstaia': 'Rússia',
  'Liudmila Petruchévskaia': 'Rússia', 'Liudmila Ulítskaia': 'Rússia', 'Maria Stepánova': 'Rússia',
  'Mikhail Bulgákov': 'Rússia', 'Nikolai Gógol': 'Rússia', 'Nikolai Leskov': 'Rússia', 'Oksana Vassiákina': 'Rússia',
  'Sofia Kovalévskaia': 'Rússia', 'Varlam Chalámov': 'Rússia', 'Vassili Grossman': 'Rússia', 'Vladimir Nabokov': 'Rússia',
  'Vladímir Sorókin': 'Rússia',
  // Itália (Roma antiga incluída)
  'Alba de Céspedes': 'Itália', 'Andrea Bajani': 'Itália', 'Antonio Moresco': 'Itália', 'Boécio': 'Itália',
  'Cícero': 'Itália', 'Dante Alighieri': 'Itália', 'Dino Buzzati': 'Itália', 'Domenico Starnone': 'Itália',
  'Emanuele Barelli e Sergio Pennacchietti': 'Itália', 'Francesco Alberoni': 'Itália',
  'Francesco Alberoni e Salvatore Veca': 'Itália', 'Giovanni Boccaccio': 'Itália', 'Italo Calvino': 'Itália',
  'Italo Svevo': 'Itália', 'Lucrécio': 'Itália', 'Luigi Pirandello': 'Itália', 'Marco Aurélio': 'Itália',
  'Natalia Ginzburg': 'Itália', 'Ovídio': 'Itália', 'Sandro Veronesi': 'Itália', 'Sêneca': 'Itália',
  'Umberto Eco': 'Itália', 'Virgílio': 'Itália', 'Erasmo de Roterdã': 'Países Baixos',
  // Espanha
  'Alana S. Portero': 'Espanha', 'Andrés Montero': 'Chile', 'Antonio Garrido': 'Espanha', 'Beatriz Serrano': 'Espanha',
  'Carlos Ruiz Zafón': 'Espanha', 'Enrique Vila-Matas': 'Espanha', 'Federico García Lorca': 'Espanha',
  'Irene Solà': 'Espanha', 'Irene Vallejo': 'Espanha', 'Javier Marías': 'Espanha', 'José Ortega y Gasset': 'Espanha',
  'Juan Gómez Bárcena': 'Espanha', 'Julián Marías': 'Espanha', 'Marcelo Demarzo e Javier García Campayo': 'Brasil',
  'Miguel de Cervantes': 'Espanha', 'Rosa Montero': 'Espanha', 'Allan Percy': 'Espanha',
  // Grécia (antiga e moderna)
  'Aristóteles': 'Grécia', 'Epicteto': 'Grécia', 'Epicuro': 'Grécia', 'Esopo': 'Grécia', 'Ésquilo': 'Grécia',
  'Eurípides': 'Grécia', 'Heráclito': 'Grécia', 'Hesíodo': 'Grécia', 'Homero': 'Grécia', 'Platão': 'Grécia',
  'Sófocles': 'Grécia',
  // Países Nórdicos
  'Ann Heberlein': 'Suécia', 'Selma Lagerlöf': 'Suécia', 'Halldór Laxness': 'Islândia', 'Jón Kalman Stefánsson': 'Islândia',
  'Jon Fosse': 'Noruega', 'Jostein Gaarder': 'Noruega', 'Knut Hamsun': 'Noruega', 'Torborg Nedreaas': 'Noruega',
  'Tove Ditlevsen': 'Dinamarca',
  // Holanda
  'Baruch de Espinosa': 'Países Baixos',
  // Ásia
  'Banana Yoshimoto': 'Japão', 'Haruki Murakami': 'Japão', 'Hiro Arikawa': 'Japão', 'Junichiro Tanizaki': 'Japão',
  'Kenzaburō Ōe': 'Japão', 'Michiko Aoyama': 'Japão', 'Mieko Kawakami': 'Japão', 'Minae Mizumura': 'Japão',
  'Miyamoto Musashi': 'Japão', 'Mori Ōgai': 'Japão', 'Natsume Sōseki': 'Japão', 'Ryūnosuke Akutagawa': 'Japão',
  'Sayaka Murata': 'Japão', 'Sei Shōnagon': 'Japão', 'Takeda Izumo II, Miyoshi Shōraku e Namiki Senryū': 'Japão',
  'Uketsu': 'Japão', 'Yasunari Kawabata': 'Japão', 'Yoko Ogawa': 'Japão', 'Yukio Mishima': 'Japão', 'Yuko Tsushima': 'Japão',
  'Haemin Sunim': 'Coreia do Sul', 'Han Kang': 'Coreia do Sul',
  'Can Xue': 'China', 'Lao She': 'China', 'Lao Tsé': 'China', 'Lu Xun': 'China', 'Mo Yan': 'China', 'Sun Tzu': 'China',
  'Amitav Ghosh': 'Índia', 'Arundhati Roy': 'Índia', 'Avni Doshi': 'Índia',
  'Yongey Mingyur Rinpoche': 'Nepal', 'Thich Nhat Hanh': 'Vietnã',
  'Amós Oz': 'Israel', 'Yuval Noah Harari': 'Israel', 'Khalil Gibran': 'Líbano', 'Sinan Antoon': 'Iraque',
  'Shahrnush Parsipur': 'Irã', 'Marjane Satrapi': 'Irã', 'Orhan Pamuk': 'Turquia', 'Elif Shafak': 'Turquia',
  // África
  'Abdulrazak Gurnah': 'Tanzânia', 'Aminata Sow Fall': 'Senegal', 'Amos Tutuola': 'Nigéria', 'Balla Fofana': 'Mali',
  'Buchi Emecheta': 'Nigéria', 'Chimamanda Ngozi Adichie': 'Nigéria', 'Chinua Achebe': 'Nigéria',
  'Damilare Kuku': 'Nigéria', 'Hisham Matar': 'Líbia', 'J.M. Coetzee': 'África do Sul', 'L. Ake Assi': 'Costa do Marfim',
  'Ngugi wa Thiong’o': 'Quênia', "Ngugi wa Thiong'o": 'Quênia', 'Scholastique Mukasonga': 'Ruanda', 'Wole Soyinka': 'Nigéria',
  // Oceania
  'Gerald Murnane': 'Austrália', 'Markus Zusak': 'Austrália',
  // Suíça (psicologia)
  'Carl Gustav Jung': 'Suíça', 'H. P. Blavatsky': 'Rússia',
  // Acréscimos de 28/12/2026
  'Angelo Segrillo': 'Brasil', 'Lygia Fagundes Telles': 'Brasil', 'Monique Malcher': 'Brasil', 'Taylane Cruz': 'Brasil', 'Hermann Broch': 'Áustria',
  'Julieta Correa': 'Argentina', 'Kent Haruf': 'Estados Unidos', 'Patrick Radden Keefe': 'Estados Unidos',
  'Susan Choi': 'Estados Unidos', 'Viola Davis e James Patterson': 'Estados Unidos',
  'Nadiêjda Khvoschínskaia': 'Rússia', 'Violaine Bérot': 'França',
  'George Steiner': 'Estados Unidos', 'Maryse Condé': 'França',
};

// Região dentro do país, quando ela é a voz do autor mas não existe separada no mapa:
// acende a França e aparece como "França/Guadalupe" (pedido dela, 28/12/2026).
const AUTOR_REGIAO = { 'Maryse Condé': 'Guadalupe' };
function regiaoDoLivro(book) {
  const k = mundoNorm(book && book.author);
  const a = k && Object.keys(AUTOR_REGIAO).find(x => mundoNorm(x) === k);
  return a ? AUTOR_REGIAO[a] : null;
}
// "Guadalupe" → França (para o campo de busca do globo)
function paisDaRegiao(texto) {
  const k = mundoNorm(texto);
  const a = k && Object.keys(AUTOR_REGIAO).find(x => mundoNorm(AUTOR_REGIAO[x]) === k);
  return a ? mundoPais(AUTOR_PAIS[a]) : null;
}

// Gentílicos (masculino singular; as outras formas saem de formasGentilico) — para a
// busca do Acervo entender "cubanos", "escritora japonesa", "literatura russa".
const GENTILICOS = {
  'África do Sul': 'sul-africano', 'Albânia': 'albanês', 'Alemanha': 'alemão', 'Angola': 'angolano', 'Argélia': 'argelino',
  'Argentina': 'argentino', 'Austrália': 'australiano', 'Áustria': 'austríaco', 'Bélgica': 'belga', 'Belarus': 'bielorrusso',
  'Bolívia': 'boliviano', 'Bósnia e Herzegovina': 'bósnio', 'Brasil': 'brasileiro', 'Bulgária': 'búlgaro',
  'Cabo Verde': 'cabo-verdiano', 'Camarões': 'camaronês', 'Canadá': 'canadense', 'Chile': 'chileno', 'China': 'chinês',
  'Colômbia': 'colombiano', 'Coreia do Sul': 'coreano sul-coreano', 'Costa do Marfim': 'marfinense', 'Costa Rica': 'costarriquenho',
  'Croácia': 'croata', 'Cuba': 'cubano', 'Dinamarca': 'dinamarquês', 'Egito': 'egípcio', 'El Salvador': 'salvadorenho',
  'Equador': 'equatoriano', 'Eslováquia': 'eslovaco', 'Eslovênia': 'esloveno', 'Espanha': 'espanhol',
  'Estados Unidos': 'americano norte-americano estadunidense', 'Estônia': 'estoniano', 'Etiópia': 'etíope', 'Finlândia': 'finlandês',
  'França': 'francês', 'Gana': 'ganês', 'Grécia': 'grego', 'Guatemala': 'guatemalteco', 'Haiti': 'haitiano', 'Hungria': 'húngaro',
  'Índia': 'indiano', 'Irã': 'iraniano persa', 'Iraque': 'iraquiano', 'Irlanda': 'irlandês', 'Islândia': 'islandês',
  'Israel': 'israelense', 'Itália': 'italiano romano', 'Jamaica': 'jamaicano', 'Japão': 'japonês nipônico', 'Líbano': 'libanês',
  'Líbia': 'líbio', 'Lituânia': 'lituano', 'Mali': 'malinês', 'Marrocos': 'marroquino', 'México': 'mexicano',
  'Moçambique': 'moçambicano', 'Moldávia': 'moldavo', 'Nepal': 'nepalês', 'Nicarágua': 'nicaraguense', 'Nigéria': 'nigeriano',
  'Noruega': 'norueguês', 'Países Baixos': 'holandês neerlandês', 'Palestina': 'palestino', 'Paquistão': 'paquistanês',
  'Paraguai': 'paraguaio', 'Peru': 'peruano', 'Polônia': 'polonês', 'Portugal': 'português', 'Quênia': 'queniano',
  'Reino Unido': 'inglês britânico escocês galês', 'República Dominicana': 'dominicano', 'Romênia': 'romeno', 'Ruanda': 'ruandês',
  'Rússia': 'russo soviético', 'Senegal': 'senegalês', 'Sérvia': 'sérvio', 'Síria': 'sírio', 'Suécia': 'sueco', 'Suíça': 'suíço',
  'Taiwan': 'taiwanês', 'Tanzânia': 'tanzaniano', 'Tchéquia': 'tcheco', 'Tunísia': 'tunisiano', 'Turquia': 'turco',
  'Ucrânia': 'ucraniano', 'Uruguai': 'uruguaio', 'Venezuela': 'venezuelano', 'Vietnã': 'vietnamita', 'Zimbábue': 'zimbabuano',
};

// ── helpers ───────────────────────────────────────────────────────────
function mundoNorm(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[’']/g, "'").replace(/\s+/g, ' ').trim();
}
const _PAIS_POR_NOME = {};
const _PAIS_POR_ID = {};
[...MUNDO_PAISES.map(p => [...p, false]), ...MUNDO_EXTRAS.map(p => [...p, true])].forEach(([id, nome, cont, extra]) => {
  const reg = { id, nome, continente: cont, extra };
  _PAIS_POR_NOME[mundoNorm(nome)] = reg;
  _PAIS_POR_ID[id] = reg;
});
const _AUTOR_IDX = {};
Object.keys(AUTOR_PAIS).forEach(a => { _AUTOR_IDX[mundoNorm(a)] = AUTOR_PAIS[a]; });

// Nome livre ("EUA", "Inglaterra", "brasil") → registro do país, ou null.
function mundoPais(nome) {
  const k = mundoNorm(nome);
  if (!k) return null;
  if (_PAIS_POR_NOME[k]) return _PAIS_POR_NOME[k];
  const al = MUNDO_ALIASES[k];
  return al ? _PAIS_POR_NOME[mundoNorm(al)] : null;
}
function mundoPaisPorId(id) { return _PAIS_POR_ID[id] || null; }

// País do autor pelo dicionário (nome inteiro; senão o primeiro nome antes de " e " / ",").
function paisDoAutor(author) {
  const a = String(author || '').split('·')[0];
  const k = mundoNorm(a);
  if (!k) return null;
  if (_AUTOR_IDX[k]) return mundoPais(_AUTOR_IDX[k]);
  const primeiro = mundoNorm(a.split(/,| e /)[0]);
  if (_AUTOR_IDX[primeiro]) return mundoPais(_AUTOR_IDX[primeiro]);
  const nob = (typeof window !== 'undefined' && window.nobelForAuthor) ? window.nobelForAuthor(a) : null;
  const npais = nob && (nob.country || nob.pais || nob[2]);
  return npais ? mundoPais(npais) : null;
}

// "cubano" → cubano, cubana, cubanos, cubanas (já sem acento)
function formasGentilico(g) {
  const k = mundoNorm(g);
  if (k.endsWith('ao')) { const r = k.slice(0, -2); return [k, r + 'a', r + 'aes', r + 'as']; }
  if (k.endsWith('ol')) { const r = k.slice(0, -1); return [k, k + 'a', r + 'is', k + 'as']; }
  if (k.endsWith('es')) return [k, k + 'a', k + 'es', k + 'as'];
  if (k.endsWith('o')) { const r = k.slice(0, -1); return [k, r + 'a', k + 's', r + 'as']; }
  return [k, k + 's'];
}
const _GENTILICO_IDX = {};
Object.keys(GENTILICOS).forEach(nome => GENTILICOS[nome].split(' ').forEach(g =>
  formasGentilico(g).forEach(f => { _GENTILICO_IDX[f] = nome; })));

// Texto da busca → país, ou null: "Cuba", "cubanos", "autores cubanos", "livros de escritoras japonesas".
// Só vale quando, tiradas as palavras de ligação, sobra exatamente um país ou gentílico
// ("O livreiro de Cabul" e "Bertrand Russell" seguem como busca comum).
const _BUSCA_LIGACAO = /^(autor|autora|autores|autoras|escritor|escritora|escritores|escritoras|livro|livros|literatura|romance|romances|de|do|da|dos|das|em|no|na|meu|meus|os|as|o|a)$/;
function paisDaBusca(texto) {
  const k = mundoNorm(texto);
  if (!k) return null;
  const direto = mundoPais(k);
  if (direto) return direto;
  const palavras = k.split(' ');
  while (palavras.length && _BUSCA_LIGACAO.test(palavras[0])) palavras.shift();
  const resto = palavras.join(' ');
  return mundoPais(resto) || (_GENTILICO_IDX[resto] ? mundoPais(_GENTILICO_IDX[resto]) : null);
}

// Autor que o dicionário não conhece, mas que ela já marcou em OUTRO livro dele: vale para todos.
function paisMarcadoDoAutor(author) {
  const k = mundoNorm(author);
  if (!k || k === 'anonimo') return null;
  const irmao = (window.BOOKS || []).find(x => x && !x.deleted && x.country && mundoNorm(x.author) === k);
  return irmao ? mundoPais(irmao.country) : null;
}

// O país do livro: o que ela marcou em Editar livro vence; senão, a voz do autor.
// Devolve { ...registro, origem: 'manual' | 'autor' } ou null.
function paisDoLivro(book) {
  if (!book) return null;
  if (book.country) {
    const p = mundoPais(book.country);
    if (p) return { ...p, origem: 'manual' };
  }
  const p = paisDoAutor(book.author) || paisMarcadoDoAutor(book.author);
  return p ? { ...p, origem: 'autor' } : null;
}

Object.assign(window, {
  MUNDO_PAISES, MUNDO_EXTRAS, MUNDO_CONTINENTES, AUTOR_PAIS,
  mundoNorm, mundoPais, mundoPaisPorId, paisDoAutor, paisDoLivro, paisDaBusca, regiaoDoLivro, paisDaRegiao,
});
