import {App} from './workspace';
import {demos} from '@/lib/sizing';
import {chatGPTSignInPath} from './chatgpt-auth';
export default function Home(){return <App initial={demos[0]} signIn={chatGPTSignInPath('/#seller')}/>}
