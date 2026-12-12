// Android measures a headline that fills the row to the pixel as one line more than it draws and leaves a blank line
// under it. One dp of room in the measure pass settles it.
export const TITLE_MEASURE_SLACK = { marginRight: -1 } as const
