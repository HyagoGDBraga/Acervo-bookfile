Pacotes npm `docx-preview` 0.4.1 e `jszip` 3.10.2, sem alterações, juntos em um arquivo só.
Mostra documentos .docx na prévia, dentro do navegador.

Para atualizar, em uma pasta vazia:

    npm i docx-preview esbuild
    echo "export { renderAsync } from 'docx-preview';" > d.mjs
    npx esbuild d.mjs --bundle --minify --format=esm --platform=browser --legal-comments=inline --outfile=docx-preview.js

Copie o resultado para uma pasta com a versão nova e troque o caminho em
`public/js/componentes/documento.js`.
