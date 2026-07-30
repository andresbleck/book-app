/** Libro normalizado. Tipo compartido por servicios, modelos y componentes. */
export interface Book {
  id: string
  title: string
  author: string | null
  publishYear: number | null
  category: string | null
  coverUrl: string | null
}
