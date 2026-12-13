export type Boarding = {
  period: "annual" | "jan-sep";
  year: number;
  mode: string;
  boardings: number;
  source: string;
};
