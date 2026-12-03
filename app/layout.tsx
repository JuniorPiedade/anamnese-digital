import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'Anamnese Digital', description: 'Uma experiência de cuidado personalizada.' };
export default function RootLayout({children}: Readonly<{children: React.ReactNode}>) {
 return <html lang="pt-BR"><body>{children}</body></html>;
}
