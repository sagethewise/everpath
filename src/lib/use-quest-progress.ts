import {useEffect,useState,useCallback} from "react";
import {activeProfile,DEFAULT_PROFILE,journeyProfile,knownProfiles,namedProfile,PROGRESS_EVENT,profileLabel,readProgress,setActiveProfile,writeProgress} from "./quest-progress.mjs";
import type {Progress} from "./eligibility-model.mjs";
export function useQuestProgress(legacyKey?:string){
 const [profile,setProfile]=useState(DEFAULT_PROFILE),[progress,setProgress]=useState<Record<number,Progress>>({}),[profiles,setProfiles]=useState<string[]>([DEFAULT_PROFILE]),[error,setError]=useState(false),[ready,setReady]=useState(false);
 const refresh=useCallback(()=>{try{const p=legacyKey?journeyProfile(legacyKey):activeProfile(localStorage);setProfile(p);setProgress(readProgress(localStorage,p));setProfiles([...new Set([...knownProfiles(localStorage),p])]);setError(false);setReady(true)}catch{setReady(false);setError(true)}},[legacyKey]);
 useEffect(()=>{refresh();window.addEventListener(PROGRESS_EVENT,refresh);window.addEventListener("storage",refresh);return()=>{window.removeEventListener(PROGRESS_EVENT,refresh);window.removeEventListener("storage",refresh)}},[refresh]);
 const select=(p:string)=>{try{setActiveProfile(localStorage,p);window.dispatchEvent(new Event(PROGRESS_EVENT));return true}catch{setError(true);return false}};
 const create=(name:string)=>{try{return select(namedProfile(name))}catch{setError(true);return false}};
 const update=(id:number,state:Progress)=>{if(!ready)return;try{const current=legacyKey?journeyProfile(legacyKey):activeProfile(localStorage);if(current!==profile){refresh();return}setProgress(writeProgress(localStorage,current,id,state));window.dispatchEvent(new Event(PROGRESS_EVENT))}catch{setError(true)}};
 return {profile,label:profileLabel(profile),profiles,progress,error,ready,pinned:!!legacyKey,select,create,update};
}
export type QuestProgressModel=ReturnType<typeof useQuestProgress>;
