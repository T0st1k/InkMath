import {readFileSync,writeFileSync} from 'node:fs'
import {NtExecutable,NtExecutableResource} from 'pe-library'
import {Resource,Data} from 'resedit'

export function brandWindows(input,output){
 const exe=NtExecutable.from(readFileSync(input))
 const res=NtExecutableResource.from(exe)
 const groups=Resource.IconGroupEntry.fromEntries(res.entries)
 if(!groups.length)throw Error('Missing Windows icon group')
 const icons=Data.IconFile.from(readFileSync('icon.ico')).icons.map(i=>i.data)
 for(const {id,lang} of groups)Resource.IconGroupEntry.replaceIconsForResource(res.entries,id,lang,icons)
 res.outputResource(exe)
 writeFileSync(output,Buffer.from(exe.generate()))
}
