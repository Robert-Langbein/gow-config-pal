export interface TemplateConfigNode {
  "@_Name"?: string;
  "@_Target"?: string;
  "@_Type"?: string;
  "@_Description"?: string;
  "@_Display"?: string;
  "#text"?: string;
}

export interface TemplateContainerNode {
  Container: {
    Config?: TemplateConfigNode | TemplateConfigNode[];
    [key: string]: unknown;
  };
}
