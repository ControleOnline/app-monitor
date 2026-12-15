[![Scrutinizer Code Quality](https://scrutinizer-ci.com/g/controleonline/app-monitor/badges/quality-score.png?b=master)](https://scrutinizer-ci.com/g/controleonline/app-monitor/?branch=master)

# app-monitor

Painel do C3PO, o monitor da Controle Online: fork do [app-community](https://github.com/ControleOnline/app-community) (React Native/Expo web) com as telas de gestão do monitor, servido em `/admin` ao lado da [api-monitor](https://github.com/ControleOnline/api-monitor).

## Escopo

- Empresas, usuários e configuração de cada empresa (banco do cliente, monitores, IAs, canais e política de alertas).
- Serviços monitorados com status, histórico e os não monitorados.
- Código do app-community acompanhado pelo remote `upstream`.

## Pacotes da comunidade

O monitor instala só `ui-common`, `ui-default`, `ui-layout`, `ui-login`, `ui-users`, `ui-people`, `ui-config` e `ui-translate` (o `DefaultProvider` do `ui-common` exige o store `translate`). Sem módulos de negócio (pedidos, produtos, loja, logística, financeiro) e sem SDKs de pagamento: os imports de Cielo/Getnet/InfinitePay do `ui-common` caem em `src/stubs/nativePayment.js`, e os stores que os serviços globais do `ui-common`/`ui-layout` exigem ficam vazios em `src/store/hostServiceStores.js`.

## Instalacao

[Instalacao na wiki](https://github.com/ControleOnline/app-monitor/wiki/Instalacao)

### Contact for Developers

<a href="https://chat.whatsapp.com/EjMN2VQ8jnf2J02FYtzitq" target="_blank">
  <img src="https://static.whatsapp.net/rsrc.php/yZ/r/JvsnINJ2CZv.svg" />
</a>

### Top contributors

<a href="https://github.com/ControleOnline/app-monitor/graphs/contributors" target="_blank">
  <img src="https://contrib.rocks/image?repo=ControleOnline/app-monitor" />
</a>

## Links obrigatorios

- [Documentacao para clientes](http://ajuda.controleonline.com/)
- [Site institucional](http://controleonline.com/)
- [Wiki tecnica](https://github.com/ControleOnline/app-monitor/wiki)
