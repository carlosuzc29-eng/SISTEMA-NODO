import { Inter, Plus_Jakarta_Sans, Sometype_Mono } from "next/font/google";

/* Display: titulares pesados con tracking cerrado */
export const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta-sans",
  display: "swap",
});

/* Texto: cuerpo, tablas, captions */
export const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

/* Mono: etiquetas meta, códigos y cifras */
export const sometypeMono = Sometype_Mono({
  subsets: ["latin"],
  variable: "--font-sometype-mono",
  display: "swap",
});
