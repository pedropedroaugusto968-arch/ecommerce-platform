# APEX Store — E-commerce Platform (fases 1 e 2)

Projeto web de portfólio com catálogo fictício, carrinho, pedidos **simulados**, painel de administração e banco SQLite. Não realiza pagamentos, entregas ou transações reais.

## Executar
Requer Node.js 22.13+ (recomendado 24 LTS). Abra a pasta no terminal:
```sh
npm start
```
**Fase 1:** abra http://localhost:3000. Explore produtos, busca, categoria, carrinho local e pedido de demonstração. A API calcula o valor do pedido a partir do catálogo e baixa o estoque.

**Fase 2:** abra http://localhost:3000/admin. Para o ambiente local, usuário `admin`, senha demonstrativa `demo-apex-2026`. O painel mostra inventário, cadastro/edição de produtos, visibilidade, pedidos e totais simulados. Sessões expiram e são locais ao processo. Para trocar a senha antes de iniciar, defina ADMIN_PASSWORD na sessão do terminal. Não use credenciais pessoais.

## Tecnologias
Node.js, HTML sem dependências, CSS responsivo, JavaScript, REST e SQLite nativo. O banco `data/shop.sqlite` é criado automaticamente com seis produtos fictícios. O carrinho usa armazenamento do navegador.

## Testes
```sh
npm test
```
O teste usa banco temporário em memória. GitHub Pages hospeda sites estáticos; este projeto depende do servidor Node para a API e o painel. Não publique o banco local, não use dados reais, não exponha esta demonstração diretamente à internet.
