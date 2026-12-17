import css from './acesso.module.css';

export function SimboloTopus({ compacto = false }: { compacto?: boolean }) {
  return (
    <svg width={compacto ? 32 : 52} height={compacto ? 28 : 46} viewBox="270 340 710 628" fill="var(--azul-topus)" aria-hidden="true">
      <path d="M302 362.5H948Q968 362.5 968 383V445C968 482 942 510 908 510H302Q282 510 282 489V383Q282 362.5 302 362.5Z" />
      <path d="M694 536Q697 536 697 539V928Q697 945.5 679 945.5H519Q501.5 945.5 501.5 928V707C501.5 614 582 536 675 536Z" />
    </svg>
  );
}

export function MarcaProduto({ variante = 'nome' }: { variante?: 'nome' | 'cabecalho' | 'abertura' }) {
  const compacta = variante === 'cabecalho';
  // Na abertura o símbolo é animado separadamente, antes de revelar “opus”.
  const nomeCompleto = variante === 'nome';
  return (
    <div className={compacta ? css.marcaCompacta : css.marca}>
      {compacta && <SimboloTopus compacto />}
      <svg
        className={css.logotipoTopus}
        role="img"
        aria-label="Topus"
        viewBox={nomeCompleto ? '720 220 960 310' : '904 220 776 310'}
        preserveAspectRatio="xMinYMid meet"
        fill="currentColor"
        fillRule="evenodd"
        width={compacta ? 92 : 153}
        height={compacta ? 37 : 50}
      >
        {nomeCompleto && <path d="M735 238H920Q922.5 238 922.5 241V271Q922.5 273.5 920 273.5H849.5V451Q849.5 454 847 454H811Q808 454 808 451V273.5H735Q732 273.5 732 271V241Q732 238 735 238Z"/>}
        <path d="M1001 283C1053 283 1093.5 318 1093.5 370S1053 457 1001 457 908.5 422 908.5 370 949 283 1001 283ZM1001 314C971 314 949 338 949 370S971 423.5 1001 423.5 1052.5 402 1052.5 370 1031 314 1001 314Z"/>
        <path d="M1119 288H1152Q1154.5 288 1154.5 291V311C1167 292 1188 283 1214 283 1263 283 1299.5 319 1299.5 370S1263 457.5 1214 457.5C1189 457.5 1169 449 1156 432V513Q1156 515.5 1153 515.5H1119Q1116.5 515.5 1116.5 513V291Q1116.5 288 1119 288ZM1207 314C1177 314 1155 337 1155 370S1177 425 1207 425 1259 402 1259 370 1237 314 1207 314Z"/>
        <path d="M1326 288H1361Q1363.5 288 1363.5 291V379C1363.5 410 1380 425.5 1408 425.5 1435 425.5 1455.5 405 1455.5 376V291Q1455.5 288 1458 288H1491Q1493.5 288 1493.5 291V452Q1493.5 454.5 1491 454.5H1459Q1456 454.5 1456 452V431C1441 449 1423 457.5 1397 457.5 1352 457.5 1323.5 429 1323.5 383V291Q1323.5 288 1326 288Z"/>
        <path d="M1661 306L1642 332C1626 321 1609 314.5 1591 314.5 1572 314.5 1559.5 321 1559.5 334 1559.5 348 1576 351 1603 357 1642 366 1667 378 1667 410 1667 441 1638 457.5 1594 457.5 1562 457.5 1534 449 1513 432L1534 405C1554 419 1575 427 1596 427 1616 427 1627 421 1627 408 1627 395 1612 391 1585 385 1547 377 1520 363 1520 333 1520 302 1550 284 1591 284 1619 284 1643 292 1661 306Z"/>
      </svg>
    </div>
  );
}
