import type {Metadata} from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Vibe Coding Library — Find workflows for any task',
  description: 'Find a workflow by goal or symptom. Load the instructions for the next step through an MCP-compatible agent.',
  metadataBase: new URL('https://vibe-coding-library.artem-satsuk.chatgpt.site'),
  alternates: {canonical: '/'},
  icons: {icon: '/icon.png', shortcut: '/icon.png'}
};

export default function RootLayout({children}: Readonly<{children: React.ReactNode}>) {
  return <html lang="en"><body>{children}</body></html>;
}
