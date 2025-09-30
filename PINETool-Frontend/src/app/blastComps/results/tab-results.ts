export interface TabResults {
    selected: boolean;
    blastdb: string;
    qseqid: string;
    sseqid: number;
    pident: number;
    length: number;
    mismatch: number;
    gapopen: number;
    qstart: number;
    qend: number;
    sstart: number;
    send: number;
    evalue: number;
    bitscore: number;
}
