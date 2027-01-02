// The texts of the diagrams of the page on the architecture, in each
// language: the components of the engine, the blocks of a file and the steps of
// a search. What they say is what docs/format.md, docs/index.md and
// docs/durability.md of aildb say.

/** The components, in the layers they are drawn in, each with its sources. */
export const LAYERS = [
  ['entry', ['cli', 'mcp', 'library']],
  ['make', ['files', 'readers', 'speech', 'embed']],
  ['find', ['groups', 'integers', 'vectors']],
  ['store', ['writer', 'file', 'reader']],
]

export const SOURCES = {
  cli: 'src/main.rs, src/cli/',
  mcp: 'src/mcp/',
  library: 'src/lib.rs',
  files: 'src/index/tree.rs, repository.rs',
  readers: 'src/index/extract.rs, chunk.rs',
  speech: 'src/transcribe/',
  embed: 'src/embed/',
  groups: 'src/search/groups.rs',
  integers: 'src/search/int8.rs',
  vectors: 'src/search/score.rs, topk.rs',
  writer: 'src/store/writer.rs, compact.rs',
  file: 'src/format/',
  reader: 'src/store/reader.rs',
}

/** The components that each way passes, in its order. */
export const FLOWS = {
  index: ['files', 'readers', 'speech', 'embed', 'writer', 'file'],
  search: ['embed', 'file', 'reader', 'groups', 'integers', 'vectors'],
}

/** The blocks of a file that was written once and added to once. */
export const BLOCKS = ['header', 'segment', 'attachment', 'root', 'segment2', 'root2', 'tail']

export const MODES = ['exact', 'recall', 'probes']
export const STEPS = ['means', 'first', 'left', 'rest', 'result']

const en = {
  flows: { all: 'Components', index: 'An index run', search: 'A search' },
  flowsLabel: 'What the diagram shows',
  sources: 'Sources',
  layers: { entry: 'Entry', make: 'From files to vectors', find: 'Search', store: 'Storage' },
  nodes: {
    cli: ['Command line', 'Reads the arguments, prints the results as lines of JSON and turns an error into an exit status. No other part of the engine prints or ends the process.'],
    mcp: ['MCP server', 'Answers an agent over standard input and output. The model stays loaded between two questions, and the index is opened again when its file has changed.'],
    library: ['Rust library', 'What the command line is made of. A Rust program calls it in its own process, as aildb-desktop does.'],
    files: ['Files', 'Lists the files of a directory, in a Git work tree those that Git tracks or does not ignore, or has Git fetch the last commit of a repository. A file whose length and time are those of the last run is not read again.'],
    readers: ['Readers', 'One reader for each format: text, PDF, Excel, Word, pictures, recordings and videos. Each cuts a file into chunks that keep their place: lines, page, cells, blocks or interval.'],
    speech: ['Speech', 'whisper.cpp, linked into the executable, writes what is said in a recording or a video, a minute of sound at a time, after the detector of a voice Silero VAD.'],
    embed: ['Embedding', 'llama.cpp, linked into the executable, gives the vector of a chunk, a picture or a question from a GGUF file on the disk. With a projector, pictures and texts have vectors of one space.'],
    groups: ['Groups', 'Ranks the groups of each segment by the distance of the question and their means, and leaves out those that cannot hold a result.'],
    integers: ['8-bit integers', 'Gives each record the least and the most that it can be far from the question, from one byte for each dimension. The filters on fields are applied before.'],
    vectors: ['Vectors', 'Scores from 32-bit floats the records that can still be in the result. The sums are taken in one order on every processor, so a score has the same bits on all of them.'],
    writer: ['Writer', 'Takes the lock of the index, adds blocks to the end of the file and publishes them with a new root. A compaction writes the file again without what no root names.'],
    file: ['.aildb file', 'Vectors, fields, texts, the bytes of the files and the configuration of the index.'],
    reader: ['Reader', 'Maps the file, takes the last root that is whole and holds no lock. What is written after that root does not change what it reads.'],
  },
  blocksLabel: 'Blocks of a file',
  field: 'Part',
  holds: 'What it is',
  blocks: {
    header: ['Header', '32 bytes', [
      ['Signature', '8 bytes that name the format'],
      ['Version', '1, or 2 for an index whose files may be compressed'],
      ['Dimension and measure', '1 to 65536 elements; cosine, l2 or dot'],
      ['CRC-32', 'of the bytes before it'],
    ]],
    segment: ['Segment', 'first run', [
      ['Vectors', '32-bit floats, 4 bytes for each dimension of each record'],
      ['Records', 'a name and typed fields: text, integer or real'],
      ['Data', 'the text of each chunk, unless it is not kept'],
      ['Integers', 'the vectors again, with 1 byte for each dimension, if they are asked for'],
      ['Groups', 'the mean, the radius and the spread of each group, and the table that --recall reads'],
    ]],
    attachment: ['Attachment', 'a file', [
      ['Bytes', 'of one indexed file, as they are or in frames of Zstandard'],
      ['Name', 'in the root, with the CRC-32 of the bytes'],
    ]],
    root: ['Root 1', 'first run', [
      ['Use', 'of a reader that opened the file before root 2'],
      ['End', 'a compaction leaves it out'],
    ]],
    segment2: ['Segment', 'second run', [
      ['Records', 'of the files that are new or have changed'],
      ['Before it', 'no byte is written again'],
    ]],
    root2: ['Root 2', 'in use', [
      ['Segments', 'where each begins, and which of its records were taken out'],
      ['Sections', 'the configuration, the list of the files and that of the attachments'],
      ['CRC-32', 'of all of it: a root that was cut short is not taken'],
    ]],
    tail: ['Tail', 'not used', [
      ['Origin', 'a writer that was ended before its root was whole'],
      ['End', 'the next writer cuts it off'],
    ]],
  },
  search: {
    modesLabel: 'Kind of search',
    modes: { exact: 'Exact', recall: '--recall 0.95', probes: '--probes 3' },
    filter: 'Filter: kind=md',
    play: 'Play',
    pause: 'Pause',
    place: 'Press the picture to move the question.',
    picture: 'Records of a plane in groups, and the question among them',
    steps: {
      means: 'Compare',
      first: 'Read',
      left: 'Discard',
      rest: 'Read the rest',
      result: 'Result',
    },
    counts: { groups: 'Groups read', integers: 'Integers read', vectors: 'Vectors read' },
    of: 'of',
    legend: { query: 'question, result', read: 'scored from its vector', bounded: 'ruled out by its integers', filtered: 'did not pass the filter', removed: 'taken out' },
    missed: (n) => (n === 1 ? '1 of the 5 nearest records is in a group that was not read.' : `${n} of the 5 nearest records are in groups that were not read.`),
    whole: 'These are the 5 nearest records.',
    say: {
      means: 'The question is compared with each group, which gives the order to read them.',
      first: {
        exact: 'It begins where the nearest record can be. The circle reaches the 5th record found.',
        recall: 'The groups that the table of the index names are read first.',
        probes: 'The 3 nearest groups are read.',
      },
      left: {
        exact: 'Groups that do not reach the circle are discarded.',
        recall: 'Groups where a nearer record is not expected are discarded.',
        probes: 'Every other group is discarded.',
      },
      rest: {
        exact: 'The groups that remain are read, and the circle shrinks.',
        recall: 'The groups that remain are read, until nothing nearer is found.',
        probes: 'No other group is read.',
      },
      result: 'The 5 nearest records found, in order.',
    },
  },
}

const pt = {
  flows: { all: 'Componentes', index: 'Uma indexação', search: 'Uma busca' },
  flowsLabel: 'O que o diagrama mostra',
  sources: 'Fontes',
  layers: { entry: 'Entrada', make: 'De arquivos a vetores', find: 'Busca', store: 'Armazenamento' },
  nodes: {
    cli: ['Linha de comando', 'Lê os argumentos, imprime os resultados em linhas de JSON e converte um erro em código de saída. Nenhuma outra parte do motor imprime ou encerra o processo.'],
    mcp: ['Servidor MCP', 'Responde a um agente pela entrada e saída padrão. O modelo fica carregado entre duas perguntas, e o índice é aberto de novo quando o arquivo muda.'],
    library: ['Biblioteca Rust', 'É do que a linha de comando é feita. Um programa em Rust a chama no próprio processo, como faz o aildb-desktop.'],
    files: ['Arquivos', 'Lista os arquivos de um diretório, em uma árvore do Git os que ele rastreia ou não ignora, ou pede ao Git o último commit de um repositório. Um arquivo com o tamanho e a data da última execução não é lido de novo.'],
    readers: ['Leitores', 'Um leitor para cada formato: texto, PDF, Excel, Word, imagens, gravações e vídeos. Cada um corta o arquivo em trechos que guardam seu lugar: linhas, página, células, blocos ou intervalo.'],
    speech: ['Fala', 'O whisper.cpp, ligado ao executável, escreve o que é dito em uma gravação ou vídeo, um minuto de som por vez, depois do detector de voz Silero VAD.'],
    embed: ['Embeddings', 'O llama.cpp, ligado ao executável, dá o vetor de um trecho, de uma imagem ou de uma pergunta a partir de um arquivo GGUF no disco. Com um projetor, imagens e textos têm vetores do mesmo espaço.'],
    groups: ['Grupos', 'Ordena os grupos de cada segmento pela distância entre a pergunta e as médias deles, e deixa de fora os que não podem ter um resultado.'],
    integers: ['Inteiros de 8 bits', 'Dá a cada registro o mínimo e o máximo da sua distância até a pergunta, com um byte por dimensão. Os filtros de campos são aplicados antes.'],
    vectors: ['Vetores', 'Calcula, com floats de 32 bits, a pontuação dos registros que ainda podem estar no resultado. As somas seguem a mesma ordem em todo processador, e a pontuação tem os mesmos bits em todos.'],
    writer: ['Escritor', 'Toma a trava do índice, acrescenta blocos ao fim do arquivo e os publica com uma nova raiz. Uma compactação escreve o arquivo de novo sem o que nenhuma raiz nomeia.'],
    file: ['Arquivo .aildb', 'Vetores, campos, textos, os bytes dos arquivos e a configuração do índice.'],
    reader: ['Leitor', 'Mapeia o arquivo, adota a última raiz íntegra e não usa trava. O que é escrito depois dessa raiz não altera o que ele lê.'],
  },
  blocksLabel: 'Blocos de um arquivo',
  field: 'Parte',
  holds: 'O que é',
  blocks: {
    header: ['Cabeçalho', '32 bytes', [
      ['Assinatura', '8 bytes que nomeiam o formato'],
      ['Versão', '1, ou 2 para um índice cujos arquivos podem estar comprimidos'],
      ['Dimensão e medida', '1 a 65536 elementos; cosine, l2 ou dot'],
      ['CRC-32', 'dos bytes anteriores'],
    ]],
    segment: ['Segmento', '1ª execução', [
      ['Vetores', 'floats de 32 bits, 4 bytes por dimensão de cada registro'],
      ['Registros', 'um nome e campos com tipo: texto, inteiro ou real'],
      ['Dados', 'o texto de cada trecho, a menos que não seja guardado'],
      ['Inteiros', 'os vetores outra vez, com 1 byte por dimensão, se forem pedidos'],
      ['Grupos', 'a média, o raio e a dispersão de cada grupo, e a tabela que --recall lê'],
    ]],
    attachment: ['Anexo', 'um arquivo', [
      ['Bytes', 'de um arquivo indexado, como são ou em quadros de Zstandard'],
      ['Nome', 'na raiz, com o CRC-32 dos bytes'],
    ]],
    root: ['Raiz 1', '1ª execução', [
      ['Uso', 'de um leitor que abriu o arquivo antes da raiz 2'],
      ['Fim', 'uma compactação a deixa de fora'],
    ]],
    segment2: ['Segmento', '2ª execução', [
      ['Registros', 'dos arquivos novos ou alterados'],
      ['Antes dele', 'nenhum byte é reescrito'],
    ]],
    root2: ['Raiz 2', 'em uso', [
      ['Segmentos', 'onde cada um começa e quais dos seus registros foram retirados'],
      ['Seções', 'a configuração, a lista dos arquivos e a dos anexos'],
      ['CRC-32', 'dela inteira: uma raiz incompleta não é adotada'],
    ]],
    tail: ['Sobra', 'sem uso', [
      ['Origem', 'um escritor encerrado antes de completar sua raiz'],
      ['Fim', 'o próximo escritor a corta'],
    ]],
  },
  search: {
    modesLabel: 'Tipo de busca',
    modes: { exact: 'Exata', recall: '--recall 0.95', probes: '--probes 3' },
    filter: 'Filtro: kind=md',
    play: 'Continuar',
    pause: 'Pausar',
    place: 'Clique na figura para mover a pergunta.',
    picture: 'Registros de um plano em grupos, e a pergunta entre eles',
    steps: {
      means: 'Comparar',
      first: 'Ler',
      left: 'Descartar',
      rest: 'Ler o resto',
      result: 'Resultado',
    },
    counts: { groups: 'Grupos lidos', integers: 'Inteiros lidos', vectors: 'Vetores lidos' },
    of: 'de',
    legend: { query: 'pergunta, resultado', read: 'pontuado pelo vetor', bounded: 'descartado pelos inteiros', filtered: 'não passou no filtro', removed: 'retirado' },
    missed: (n) => (n === 1 ? '1 dos 5 registros mais próximos está em um grupo que não foi lido.' : `${n} dos 5 registros mais próximos estão em grupos que não foram lidos.`),
    whole: 'Estes são os 5 registros mais próximos.',
    say: {
      means: 'A pergunta é comparada com cada grupo, o que dá a ordem de leitura.',
      first: {
        exact: 'Começa por onde pode estar o registro mais próximo. O círculo alcança o 5º encontrado.',
        recall: 'São lidos primeiro os grupos que a tabela do índice indica.',
        probes: 'São lidos os 3 grupos mais próximos.',
      },
      left: {
        exact: 'Os grupos que não alcançam o círculo são descartados.',
        recall: 'Os grupos onde não se espera um registro mais próximo são descartados.',
        probes: 'Todos os outros grupos são descartados.',
      },
      rest: {
        exact: 'Os grupos que restam são lidos, e o círculo diminui.',
        recall: 'Os grupos que restam são lidos, até não surgir nada mais próximo.',
        probes: 'Nenhum outro grupo é lido.',
      },
      result: 'Os 5 registros mais próximos encontrados, em ordem.',
    },
  },
}

const es = {
  flows: { all: 'Componentes', index: 'Una indexación', search: 'Una búsqueda' },
  flowsLabel: 'Lo que muestra el diagrama',
  sources: 'Fuentes',
  layers: { entry: 'Entrada', make: 'De archivos a vectores', find: 'Búsqueda', store: 'Almacenamiento' },
  nodes: {
    cli: ['Línea de comandos', 'Lee los argumentos, imprime los resultados en líneas de JSON y convierte un error en código de salida. Ninguna otra parte del motor imprime ni termina el proceso.'],
    mcp: ['Servidor MCP', 'Responde a un agente por la entrada y la salida estándar. El modelo queda cargado entre dos preguntas, y el índice se abre de nuevo cuando su archivo cambia.'],
    library: ['Librería Rust', 'Es de lo que está hecha la línea de comandos. Un programa en Rust la llama en su propio proceso, como hace aildb-desktop.'],
    files: ['Archivos', 'Lista los archivos de un directorio, en un árbol de Git los que este rastrea o no ignora, o pide a Git el último commit de un repositorio. Un archivo con el tamaño y la fecha de la última ejecución no se lee de nuevo.'],
    readers: ['Lectores', 'Un lector para cada formato: texto, PDF, Excel, Word, imágenes, grabaciones y videos. Cada uno corta el archivo en fragmentos que guardan su lugar: líneas, página, celdas, bloques o intervalo.'],
    speech: ['Voz', 'whisper.cpp, enlazado en el ejecutable, escribe lo que se dice en una grabación o un video, un minuto de sonido a la vez, después del detector de voz Silero VAD.'],
    embed: ['Embeddings', 'llama.cpp, enlazado en el ejecutable, da el vector de un fragmento, de una imagen o de una pregunta a partir de un archivo GGUF en el disco. Con un proyector, imágenes y textos tienen vectores del mismo espacio.'],
    groups: ['Grupos', 'Ordena los grupos de cada segmento por la distancia entre la pregunta y sus medias, y deja fuera los que no pueden tener un resultado.'],
    integers: ['Enteros de 8 bits', 'Da a cada registro el mínimo y el máximo de su distancia a la pregunta, con un byte por dimensión. Los filtros de campos se aplican antes.'],
    vectors: ['Vectores', 'Calcula, con floats de 32 bits, la puntuación de los registros que aún pueden estar en el resultado. Las sumas siguen el mismo orden en todo procesador, y la puntuación tiene los mismos bits en todos.'],
    writer: ['Escritor', 'Toma el bloqueo del índice, añade bloques al final del archivo y los publica con una nueva raíz. Una compactación escribe el archivo de nuevo sin lo que ninguna raíz nombra.'],
    file: ['Archivo .aildb', 'Vectores, campos, textos, los bytes de los archivos y la configuración del índice.'],
    reader: ['Lector', 'Mapea el archivo, toma la última raíz íntegra y no usa bloqueo. Lo que se escribe después de esa raíz no cambia lo que lee.'],
  },
  blocksLabel: 'Bloques de un archivo',
  field: 'Parte',
  holds: 'Qué es',
  blocks: {
    header: ['Cabecera', '32 bytes', [
      ['Firma', '8 bytes que nombran el formato'],
      ['Versión', '1, o 2 para un índice cuyos archivos pueden estar comprimidos'],
      ['Dimensión y medida', '1 a 65536 elementos; cosine, l2 o dot'],
      ['CRC-32', 'de los bytes anteriores'],
    ]],
    segment: ['Segmento', '1ª ejecución', [
      ['Vectores', 'floats de 32 bits, 4 bytes por dimensión de cada registro'],
      ['Registros', 'un nombre y campos con tipo: texto, entero o real'],
      ['Datos', 'el texto de cada fragmento, salvo que no se guarde'],
      ['Enteros', 'los vectores otra vez, con 1 byte por dimensión, si se piden'],
      ['Grupos', 'la media, el radio y la dispersión de cada grupo, y la tabla que lee --recall'],
    ]],
    attachment: ['Adjunto', 'un archivo', [
      ['Bytes', 'de un archivo indexado, como son o en tramas de Zstandard'],
      ['Nombre', 'en la raíz, con el CRC-32 de los bytes'],
    ]],
    root: ['Raíz 1', '1ª ejecución', [
      ['Uso', 'de un lector que abrió el archivo antes de la raíz 2'],
      ['Fin', 'una compactación la deja fuera'],
    ]],
    segment2: ['Segmento', '2ª ejecución', [
      ['Registros', 'de los archivos nuevos o modificados'],
      ['Antes de él', 'ningún byte se reescribe'],
    ]],
    root2: ['Raíz 2', 'en uso', [
      ['Segmentos', 'dónde empieza cada uno y cuáles de sus registros se retiraron'],
      ['Secciones', 'la configuración, la lista de los archivos y la de los adjuntos'],
      ['CRC-32', 'de toda ella: una raíz incompleta no se toma'],
    ]],
    tail: ['Resto', 'sin uso', [
      ['Origen', 'un escritor que terminó antes de completar su raíz'],
      ['Fin', 'el siguiente escritor lo corta'],
    ]],
  },
  search: {
    modesLabel: 'Tipo de búsqueda',
    modes: { exact: 'Exacta', recall: '--recall 0.95', probes: '--probes 3' },
    filter: 'Filtro: kind=md',
    play: 'Continuar',
    pause: 'Pausar',
    place: 'Haz clic en la figura para mover la pregunta.',
    picture: 'Registros de un plano en grupos, y la pregunta entre ellos',
    steps: {
      means: 'Comparar',
      first: 'Leer',
      left: 'Descartar',
      rest: 'Leer el resto',
      result: 'Resultado',
    },
    counts: { groups: 'Grupos leídos', integers: 'Enteros leídos', vectors: 'Vectores leídos' },
    of: 'de',
    legend: { query: 'pregunta, resultado', read: 'puntuado por su vector', bounded: 'descartado por sus enteros', filtered: 'no pasó el filtro', removed: 'retirado' },
    missed: (n) => (n === 1 ? '1 de los 5 registros más cercanos está en un grupo que no se leyó.' : `${n} de los 5 registros más cercanos están en grupos que no se leyeron.`),
    whole: 'Estos son los 5 registros más cercanos.',
    say: {
      means: 'La pregunta se compara con cada grupo, lo que da el orden de lectura.',
      first: {
        exact: 'Empieza por donde puede estar el registro más cercano. El círculo alcanza el 5º encontrado.',
        recall: 'Se leen primero los grupos que indica la tabla del índice.',
        probes: 'Se leen los 3 grupos más cercanos.',
      },
      left: {
        exact: 'Los grupos que no alcanzan el círculo se descartan.',
        recall: 'Los grupos donde no se espera un registro más cercano se descartan.',
        probes: 'Todos los demás grupos se descartan.',
      },
      rest: {
        exact: 'Se leen los grupos que quedan, y el círculo se reduce.',
        recall: 'Se leen los grupos que quedan, hasta no hallar nada más cercano.',
        probes: 'No se lee ningún otro grupo.',
      },
      result: 'Los 5 registros más cercanos encontrados, en orden.',
    },
  },
}

export const ARCHITECTURE = { en, pt, es }
