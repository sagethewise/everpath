import {createContext,useCallback,useContext,useEffect,useState,type ReactNode} from 'react';
export type Language='en'|'tr'|'de';
const Context=createContext<{language:Language;setLanguage:(language:Language)=>void}>({language:'en',setLanguage:()=>{}});
export function LanguageProvider({children}:{children:ReactNode}){
 const [language,setLanguage]=useState<Language>(()=>{const requested=new URLSearchParams(location.search).get('lang');if(requested==='tr'||requested==='de'||requested==='en')return requested;try{const v=localStorage.getItem('everpath:language');return v==='tr'||v==='de'?v:'en'}catch{return 'en'}});
 useEffect(()=>{const url=new URL(location.href);if(url.searchParams.has('lang')){url.searchParams.delete('lang');history.replaceState(history.state,'',url.pathname+url.search+url.hash)}},[]);
 useEffect(()=>{document.documentElement.lang=language;try{localStorage.setItem('everpath:language',language)}catch{}},[language]);
 return <Context.Provider value={{language,setLanguage}}>{children}</Context.Provider>;
}
export function useLanguage(){return useContext(Context)}
export function useTranslation(){const {language}=useLanguage();return useCallback((en:string,tr:string,de:string)=>language==='tr'?tr:language==='de'?de:en,[language])}
