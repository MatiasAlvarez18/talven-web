# Paleta de color

Los colores salen de *A Dictionary of Color Combinations Vol. 1*, de Sanzo Wada.
La marca y cada demo usan **una** combinación del libro, identificada por su número.

## Marca TALVEN: combinación n.º 325

| Color del libro | Valor | Variable | Uso |
| --- | --- | --- | --- |
| Deep Slate Green | `#112f2c` | `--color-brand-900` | Fondos oscuros, botón secundario |
| Yellow Ocher | `#e2b540` | `--color-accent-400` | Acción principal y etiquetas sobre fondo oscuro |
| Naples Yellow | `#fbe6a0` | `--color-accent-300` | Estados al pasar el cursor; base de los tonos papel |
| Eugenia Red (B) | `#da525d` | `--color-signal-500` | Detalles puntuales: líneas y citas |

## Demos

| Demo | N.º | Colores de la combinación |
| --- | --- | --- |
| Gestión Web | 302 | Antwarp Blue, Nile Blue, Cream Yellow, Ecru |
| Gestión App | 271 | Deep Slate Green, Cobalt Green, Green Blue, Pomegranite Purple |
| Suite IA | 338 | Dusky Green, Orange Yellow, Carmine Red, Grayish Lavender B |
| Tienda: Hogar | 343 | Burnt Sienna, Ivory Buff, Deep Grayish Olive, Vandar Poel's Blue |
| Tienda: Indumentaria | 337 | Black, Violet Carmine, Laelia Pink, Vistoris Lake |
| Tienda: Gastronomía | 270 | Cossack Green, Sulpher Yellow, Olive Green, Eugenia Red B |
| Tienda: Tecnología | 344 | Black, Deep Lyons Blue, Cinnamon Buff, Aconite Violet |
| Institucional: Contable | 279 | Dark Tyrian Blue, Raw Sienna, Vinaceous Cinnamon, Ecru |
| Institucional: Salud | 306 | Benzol Green, Nile Blue, Dull Viridian Green, Lemon Yellow |
| Institucional: Arquitectura | 340 | Black, Peach Red, Neutral Gray, Sea Green |
| Institucional: Jurídico | 275 | Taupe Brown, Etruscan Red, Ecru, Madder Brown |

## Reglas

1. **La combinación define la familia; los tonos se derivan.** Un color del libro se aclara u
   oscurece cuando hace falta para fondos, bordes o lectura. No todos los colores de cada
   combinación tienen que aparecer.
2. **Contraste mínimo 4,5:1 en texto** (WCAG AA). Los pares principales se verifican con `npm test`.
3. **Ocre sobre oscuro, nunca como texto sobre claro.** Para eso está `--color-accent-700`.
4. **Los componentes usan variables, no valores sueltos.** Para cambiar la marca se edita
   `css/tokens.css`; para cambiar una demo, el bloque de variables al inicio de su hoja.

Los nombres y valores digitales provienen de la transcripción abierta
[dictionary-of-colour-combinations](https://github.com/mattdesl/dictionary-of-colour-combinations);
la reproducción impresa del libro puede variar.
