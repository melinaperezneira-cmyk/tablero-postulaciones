# Tablero de postulaciones: guía de instalación

Son dos piezas:

- **`Code.gs`**: el "puente" que lee y escribe en la planilla `Radar_Postulaciones`. Vive dentro de la planilla (Apps Script).
- **`index.html`**: el tablero que ven en el navegador. Vive en GitHub Pages.

Tiempo estimado: 20 a 30 minutos. No hace falta saber programar: solo copiar, pegar y hacer clic.

---

## Parte 1: el puente en la planilla (Apps Script)

### 1. Pegar el código

1. Abrí la planilla `Radar_Postulaciones` con tu cuenta de Google (la dueña de la planilla).
2. Menú **Extensiones → Apps Script**. Se abre una pestaña nueva con un editor.
3. Arriba a la izquierda, hacé clic en "Proyecto sin título" y ponele de nombre **API tablero**.
4. En el editor vas a ver un archivo `Código.gs` con unas líneas (`function myFunction() {...}`). Borralas todas.
5. Abrí el archivo `Code.gs` que te pasé, copiá **todo** su contenido y pegalo en el editor.
6. Guardá con el ícono de disquete (o Ctrl+S / Cmd+S).

### 2. Crear la clave

La clave es lo que impide que cualquiera con el link vea o cambie los datos.

1. Arriba del editor hay un menú desplegable con nombres de funciones. Elegí **`crearClave`**.
2. Hacé clic en **▶ Ejecutar**.
3. La primera vez Google pide permisos:
   - "Se requiere autorización" → **Revisar permisos** → elegí tu cuenta.
   - Si aparece "Google no verificó esta app": hacé clic en **Configuración avanzada** → **Ir a API tablero (no seguro)**. Es normal: la "app" es tu propio script.
   - **Permitir**.
4. Abajo se abre el **Registro de ejecución** con una línea así:
   `Clave del tablero (copiala y guardala en un lugar seguro): Xy7k...`
5. Copiá esa clave (24 caracteres) y guardala en un gestor de contraseñas. Es la que van a usar Agustín y vos para entrar al tablero. Pasásela a Agustín por un canal privado.

> La clave queda guardada en **Configuración del proyecto (ícono de engranaje) → Propiedades de la secuencia de comandos → CLAVE**. Si algún día quieren cambiarla, ejecutan `crearClave` otra vez y la anterior deja de funcionar.

**Prueba opcional:** elegí `probarLectura` en el menú y ejecutala. En el registro debería decir cuántos llamados leyó.

### 3. Publicar como aplicación web

1. Arriba a la derecha: **Implementar → Nueva implementación**.
2. Al lado de "Seleccionar tipo", hacé clic en el engranaje ⚙ → **Aplicación web**.
3. Completá:
   - **Descripción:** Tablero v1
   - **Ejecutar como:** **Yo** (tu cuenta)
   - **Quién tiene acceso:** **Cualquier usuario** (en inglés, *Anyone*)
4. **Implementar**. Si vuelve a pedir permisos, aceptalos igual que antes.
5. Copiá la **URL de la aplicación web**. Termina en `/exec`. La vas a necesitar en la Parte 2.

> ¿Por qué "Cualquier usuario"? Porque el tablero tiene que poder llamar al script desde GitHub. No es un riesgo: sin la clave, el script no devuelve ni modifica nada.

Prueba: pegá esa URL en una pestaña del navegador. Tiene que aparecer un texto como `{"ok":true,"mensaje":"API del tablero activa..."}`.

---

## Parte 2: el tablero en GitHub Pages

### 4. Crear el repositorio

1. Entrá a [github.com](https://github.com) (creá una cuenta gratuita si no tenés).
2. Arriba a la derecha: **+ → New repository**.
3. **Repository name:** `radar-tablero` (o el nombre que quieran).
4. Visibilidad: **Public**. Con una cuenta gratuita, GitHub Pages solo funciona con repositorios públicos. No hay problema: en el repositorio no hay datos ni la clave, solo el diseño del tablero.
5. Marcá **Add a README file** y hacé clic en **Create repository**.

### 5. Subir el tablero

1. Dentro del repositorio: **Add file → Upload files**.
2. Arrastrá el archivo `index.html` (y si querés, también este `README.md` y `Code.gs` como respaldo; ninguno tiene la clave).
3. Abajo, **Commit changes**.

### 6. Poner la URL del Apps Script

1. En el repositorio, hacé clic en `index.html` y después en el lápiz ✏️ (Edit this file).
2. Buscá esta línea (está cerca del principio del bloque `<script>`, con Ctrl+F / Cmd+F buscá `PEGAR_AQUI`):
   ```js
   const API_URL = 'PEGAR_AQUI_LA_URL_DE_APPS_SCRIPT';
   ```
3. Reemplazá `PEGAR_AQUI_LA_URL_DE_APPS_SCRIPT` por la URL que copiaste en el paso 3, **dejando las comillas**:
   ```js
   const API_URL = 'https://script.google.com/macros/s/AKfy.../exec';
   ```
4. **Commit changes** (arriba a la derecha) → **Commit changes** de nuevo.

### 7. Activar GitHub Pages

1. En el repositorio: **Settings** (pestaña de arriba) → en el menú izquierdo, **Pages**.
2. En **Build and deployment → Source**, elegí **Deploy from a branch**.
3. En **Branch**, elegí **main** y carpeta **/ (root)** → **Save**.
4. Esperá 1 o 2 minutos y recargá la página. Arriba aparece: *"Your site is live at https://TU-USUARIO.github.io/radar-tablero/"*.

### 8. Entrar

1. Abrí ese link (en la computadora y en el celular; en el celular conviene "Agregar a pantalla de inicio").
2. Pegá la clave → **Entrar**. Queda guardada en ese dispositivo; el botón **Salir** la borra.

---

## Cómo se usa

- **Kanban / Lista:** botones arriba a la izquierda.
- **Tarjetas:** borde verde = Go, ámbar = Revisar, rojo = No-go. Contorno rojo y etiqueta "Vence en X d" = vence en 7 días o menos (solo para llamados todavía abiertos, no para Enviada, Adjudicada, No adjudicada ni Descartado).
- **Editar:** tocá una tarjeta o fila → se abre el panel → cambiá Estado, Líder técnico, Próximo paso, Responsable o Notas → **Guardar cambios**. Se escribe en la planilla y se actualiza la columna "Última actualización".
- **Cambiar estado rápido (computadora):** arrastrá la tarjeta a otra columna del kanban.
- **Lista:** hacé clic en "Deadline" o "Puntaje" en el encabezado para ordenar (otro clic invierte el orden). En el celular hay un selector "Ordenar por".
- **Filtros:** recomendación, eje temático, líder técnico, tipo de cliente y búsqueda por texto. Los chips rojo y verde ("vencen en 7 días", "Go activos") también filtran al tocarlos. El tablero recuerda los filtros y la vista en cada dispositivo.
- **↻ Actualizar:** vuelve a leer la planilla (por ejemplo, después de que el sistema de Claude cargue llamados nuevos).

---

## Mantenimiento

**Si cambian algo en `Code.gs`:** pegá el código nuevo y guardá. Después **Implementar → Gestionar implementaciones → lápiz ✏️ → Versión: Nueva versión → Implementar**. Así la URL no cambia y no hay que tocar el `index.html`. (Si en cambio hacés "Nueva implementación", se genera otra URL y hay que repetir el paso 6.)

**Si cambian la clave:** ejecutar `crearClave` de nuevo. El tablero va a pedir la clave nueva la próxima vez que se abra.

**La planilla:** el tablero solo escribe en Estado, Líder técnico, Próximo paso, Responsable, Notas y Última actualización. No toca las fórmulas de "Días restantes" ni "Fit total" y no mueve columnas. Busca las columnas por nombre: si se renombra un encabezado, ese dato deja de aparecer en el tablero.

**Valores de los desplegables:** Estado y Líder técnico se toman de la pestaña `Listas`. Si agregan un estado nuevo ahí, aparece solo como columna del kanban.

## Problemas frecuentes

| Qué pasa | Qué hacer |
|---|---|
| "Falta configurar API_URL" | Repetir el paso 6. |
| "La API no respondió bien" | Revisar que la implementación tenga acceso **Cualquier usuario** y que la URL termine en `/exec` (no en `/dev`). |
| "Clave incorrecta" | Copiar la clave sin espacios. Si se perdió, ejecutar `crearClave` otra vez. |
| "No encuentro la columna…" | Se renombró un encabezado del Pipeline. Volver al nombre original. |
| El tablero no muestra un cambio que hice en la planilla | Tocar **↻ Actualizar**. |
| GitHub muestra la página vieja | Esperar 1 o 2 minutos después de cada "Commit" y recargar. |
