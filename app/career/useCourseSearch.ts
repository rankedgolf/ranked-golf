"use client";
import {useEffect,useState} from "react";
import {searchCareerCourses} from "./staging-actions";
import type {CatalogCourse} from "@/lib/career-staging/catalog";
import type {StagingTee} from "@/lib/career-staging/types";
export function useCourseSearch(search:string,initialCourses:CatalogCourse[],initialTees:StagingTee[]=[]){
 const query=search.trim();
 const [result,setResult]=useState<{query:string;courses:CatalogCourse[];tees:StagingTee[];error:boolean}|null>(null);
 useEffect(()=>{
   if(query.length<2)return;
   let ignore=false;
   const timer=setTimeout(()=>{
    searchCareerCourses(query).then(r=>{if(!ignore)setResult({query,...r});})
     .catch(()=>{if(!ignore)setResult({query,courses:[],tees:[],error:true});});
   },250);
   return()=>{ignore=true;clearTimeout(timer);};
 },[query]);
 if(!query)return {courses:initialCourses,tees:initialTees,pending:false,error:false};
 if(query.length<2)return {courses:[],tees:[],pending:false,error:false};
 if(result?.query!==query)return {courses:[],tees:[],pending:true,error:false};
 return {...result,pending:false};
}
