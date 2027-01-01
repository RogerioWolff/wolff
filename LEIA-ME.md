# WOLFF – Controle Financeiro: passo a passo

## 1. Abrir no computador
1. Baixe o arquivo `wolff.zip` (ele deve ficar em Downloads).
2. Aperte a tecla Windows, digite **PowerShell** e aperte Enter.
3. Copie, cole e aperte Enter:

```powershell
Expand-Archive "$HOME\Downloads\wolff.zip" "$HOME\Documents" -Force
code "$HOME\Documents\wolff"
```

Se aparecer que `code` não é reconhecido: abra o VS Code, clique em **Arquivo > Abrir Pasta** e escolha a pasta `wolff` em Documentos. Se o VS Code perguntar se você confia nos autores, clique em **Sim**.

## 2. Testar no computador
1. No VS Code, aperte **Ctrl+Shift+X**, pesquise **Live Server** (de Ritwick Dey) e clique em **Instalar**.
2. Aperte **Ctrl+Shift+E**, clique com o botão direito em `index.html` e escolha **Open with Live Server**.
3. O app abre no navegador. Use só para testar: o que for cadastrado aqui não vai para o app publicado.

## 3. Publicar de graça (GitHub Pages)
1. Crie uma conta em https://github.com/signup
2. No canto superior direito, clique em **+ > New repository**.
3. Nome: `wolff`. Deixe **Public**, ligue **Add README** e clique em **Create repository**.
4. No PowerShell, cole para abrir a pasta: `explorer "$HOME\Documents\wolff"`
5. No GitHub, clique em **Add file > Upload files**.
6. Na pasta aberta, aperte **Ctrl+A** e arraste tudo (inclusive a pasta `icons`) para a página. Clique em **Commit changes**.
7. Clique em **Settings > Pages**. Em **Source**, escolha **Deploy from a branch**. Em **Branch**, escolha **main** e **/(root)**. Clique em **Save**.
8. Espere até 10 minutos e atualize a página. Seu endereço será `https://SEUUSUARIO.github.io/wolff/`

O código do app fica público. Seus gastos **não**: ficam só no aparelho. Nunca envie um arquivo de backup para o GitHub.

## 4. Instalar no iPhone
1. Abra o seu endereço no **Safari**.
2. Toque em **Compartilhar** (quadrado com seta). Se não aparecer, toque antes em **…**
3. Toque em **Adicionar à Tela de Início**. Se aparecer **Abrir como App da Web**, deixe ligado. Toque em **Adicionar**.
4. Cadastre sempre abrindo pelo ícone WOLFF (o Safari e o app instalado guardam dados separados).

Depois de abrir uma vez com internet, o app funciona offline.

## 5. Instalar no computador
Abra o mesmo endereço no Chrome ou Edge e clique no ícone **Instalar** na barra de endereço.

## 6. Como usar
- **Cartões primeiro:** em Cartões > Meus cartões, informe nome, dia do fechamento e do vencimento. No cadastro da compra, use o mesmo nome em "Banco ou cartão".
- **Nova despesa:** toque em **+**, digite o valor (1500 vira R$ 15,00), o nome, a categoria e toque em **REGISTRAR COMPRA**.
- A compra entra nos gastos **uma única vez**, pelo valor total, na data da compra. As parcelas servem para controlar o que falta pagar.
- Parcelamento antigo: cadastre com a data original e marque as parcelas já pagas.

## 7. Seus dados
- iPhone e computador **não sincronizam**. Use o iPhone como principal.
- Para copiar para o computador: **Backup e Excel > Fazer backup**, envie o arquivo para você (e-mail ou iCloud Drive) e, no computador, use **Restaurar backup**. Restaurar **substitui** todos os dados daquele aparelho.
- Faça backup toda semana. Apagar o app ou limpar os dados do navegador apaga os registros.

## 8. Atualizar o app
No GitHub, **Add file > Upload files**, envie os arquivos novos e clique em **Commit changes**. Os dados continuam no aparelho. Não mude o nome do repositório: o endereço mudaria e o app abriria vazio.

## Arquivos
`index.html` (visual), `app.js` (funções), `manifest.json` e `icons` (instalação), `sw.js` (offline).
