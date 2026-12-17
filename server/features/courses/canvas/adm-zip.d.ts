/** Minimal types for the adm-zip package (it ships without TypeScript types). */
declare module "adm-zip" {
  class AdmZip {
    constructor(buffer?: Buffer);
    getEntries(): IZipEntry[];
  }

  interface IZipEntry {
    name: string; // file name only, e.g. "syllabus.pdf"
    entryName: string; // full path inside the zip
    isDirectory: boolean;
    header: { size: number };
    getData(): Buffer;
  }

  export = AdmZip;
}
