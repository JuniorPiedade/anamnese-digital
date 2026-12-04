'use client';
import Link from 'next/link';
import {useLinkStatus} from 'next/link';
import type {ReactNode} from 'react';
function Indicator(){const {pending}=useLinkStatus();return pending?<span className="nav-spinner" aria-label="Carregando"/>:null}
export default function NavLink({href,active,children}:{href:string;active:boolean;children:ReactNode}){return <Link href={href} prefetch={true} className={active?'nav-active':'nav-link'} aria-current={active?'page':undefined}>{children}<Indicator/></Link>}
