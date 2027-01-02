import type { MetadataRoute } from 'next';
import {siteOrigin} from '@/lib/tools/site';
export default function robots():MetadataRoute.Robots {return {rules:{userAgent:'*',allow:['/','/career/launch'],disallow:['/admin','/api/','/dashboard','/profile','/test','/career','/notifications','/rounds/','/forgot-password','/update-password']},sitemap:`${siteOrigin}/sitemap.xml`};}
