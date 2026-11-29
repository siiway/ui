// Copied from microsoft/fluentui
// packages/react-components/react-storybook-addon/src/docs/FluentDocsPage.tsx
// (MIT, see ../LICENSE). Changes: imports from @fluentui/react-components;
// menus for the language and the direction next to the theme picker, where
// Fluent has a switch for the direction; the menus wrap on a narrow page;
// props tables for subcomponents too; the divider's colour follows the scheme; the slots note links to
// Fluent's own page on slots; no "Stories" heading over the examples, which
// the contents list names; the props table is Controls for the first example
// when it takes args, so the table changes it.
import * as React from 'react';
import {
  DocsContext,
  ArgTypes,
  Controls,
  Title,
  Subtitle,
  Description,
  HeaderMdx,
  Primary,
  Stories,
  type DocsContextProps,
} from '@storybook/addon-docs/blocks';
import type { PreparedStory, Renderer, SBEnumType } from 'storybook/internal/types';

import { tokens, Link, Text, makeStyles, type JSXElement } from '@fluentui/react-components';
import { InfoFilled } from '@fluentui/react-icons';

import { DIR_ID, LOCALE_ID, THEME_ID, THEMES } from '../constants';
import { themes as defaultThemes, type Theme } from '../theme';

import { getDocsPageConfig } from './utils';
import { MenuPicker } from './MenuPicker';
import { ThemePicker } from './ThemePicker';
import { Toc, nameToHash } from './Toc';
import { CopyAsMarkdownButton } from './CopyAsMarkdownButton';

type PrimaryStory = PreparedStory<Renderer>;

const useStyles = makeStyles({
  divider: {
    height: '1px',
    backgroundColor: 'var(--sw-divider, #e1dfdd)',
    border: '0px none',
    margin: '48px 0px',
  },
  wrapper: {
    display: 'flex',
    gap: '16px',
  },
  toc: {
    flexBasis: '200px',
    flexShrink: 0,
    [`@media screen and (max-width: 1000px)`]: {
      display: 'none',
    },
  },
  container: {
    // without a width, this div grows wider than its parent
    width: '200px',
    flexGrow: 1,
  },
  globalTogglesContainer: {
    columnGap: tokens.spacingHorizontalXXXL,
    rowGap: tokens.spacingVerticalS,
    display: 'flex',
    flexWrap: 'wrap',
  },
  description: {
    display: 'grid',
    gridTemplateColumns: '1fr min-content',
  },
  additionalInfoWrapper: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
  },
  additionalInfo: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
    border: `1px solid ${tokens.colorNeutralStroke1}`,
    borderRadius: tokens.borderRadiusMedium,
    padding: tokens.spacingHorizontalM,
    margin: `0 ${tokens.spacingHorizontalM}`,
  },
  additionalInfoIcon: {
    alignSelf: 'center',
    color: tokens.colorBrandForeground1,
    fontSize: '24px',
    marginRight: tokens.spacingHorizontalM,
  },
  additionalInfoMessage: {
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.spacingVerticalXS,
  },
  infoIcon: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
    flex: 1,
  },
});

const useVideoClasses = makeStyles({
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingHorizontalMNudge,
  },
  preview: {
    borderRadius: tokens.borderRadiusSmall,
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingHorizontalM,
    padding: tokens.spacingHorizontalM,
    backgroundColor: tokens.colorNeutralBackground2,

    ':hover': {
      backgroundColor: tokens.colorNeutralBackground2Hover,
    },
  },
  image: {
    width: '200px',
  },
});

const VideoPreviews: React.FC<{
  videos: {
    href: string;
    preview: string;
    source: 'youtube';
    title: string;
  }[];
}> = props => {
  const { videos } = props;
  const classes = useVideoClasses();

  return (
    <div className={classes.container}>
      {videos.map(video => (
        <Link className={classes.preview} href={video.href} target="_blank" key={video.href}>
          <img alt={`Video: ${video.preview}`} src={video.preview} className={classes.image} />
          <Text>{video.title}</Text>
        </Link>
      ))}
    </div>
  );
};

const getNativeElementsList = (elements: SBEnumType['value']): React.ReactElement => {
  const elementsArr = elements?.map((el, idx) => [
    <code key={idx}>{`<${el}>`}</code>,
    idx !== elements.length - 1 ? ', ' : ' ',
  ]);

  return (
    <>
      {elementsArr}
      {elementsArr.length > 1 ? 'elements' : 'element'}
    </>
  );
};

const slotRegex = /as\?:\s*"([^"]+)"/;
/**
 * NOTE: this function mutates original story argTypes including all story subcomponents if they are present
 */
function withSlotEnhancer(story: PreparedStory, options: { slotsApi?: boolean; nativePropsApi?: boolean }) {
  const hasArgAsProp = options.nativePropsApi ? story.argTypes.as?.type?.name === 'enum' : false;
  const argAsProp = hasArgAsProp ? (story.argTypes.as.type as SBEnumType).value : null;
  let hasArgAsSlot = false;

  type ArgTypes = Record<
    string,
    {
      table?: { type: { summary?: string } };
      type: { name?: string };
    }
  >;

  type InternalComponentApi = {
    __docgenInfo: {
      props?: ArgTypes;
    };
  };

  const transformArgTypeNameWithSlotShorthand = (typeName: string) => {
    const match = typeName.match(slotRegex);

    if (match) {
      hasArgAsSlot = true;
      return `Slot<\"${match[1]}\">`;
    }

    if (typeName.includes('WithSlotShorthandValue')) {
      hasArgAsSlot = true;
      return `Slot`;
    }

    return typeName;
  };

  /**
   * Transform the arg types with slot shorthand (mutates the arg types object reference)
   * This is necessary to ensure that the arg types are correctly displayed in the docs page
   */
  const transformArgTypesWithSlotShorthand = (argTypes: ArgTypes) => {
    Object.values(argTypes).forEach(argType => {
      // Transform the type summary if it exists
      if (argType?.table?.type?.summary) {
        argType.table.type.summary = transformArgTypeNameWithSlotShorthand(argType.table.type.summary);
      }
      // Transform the type name if it exists
      if (argType?.type?.name) {
        argType.type.name = transformArgTypeNameWithSlotShorthand(argType.type.name);
      }
    });
  };

  const transformComponentDocGenProps = (component: InternalComponentApi) => {
    const docGenProps = component?.__docgenInfo?.props;
    if (docGenProps) {
      transformArgTypesWithSlotShorthand(docGenProps);
    }
  };

  const component = story.moduleExport;

  if (options.slotsApi) {
    // Transform the arg types with slot shorthand (mutates the arg types object reference)
    transformArgTypesWithSlotShorthand(story.argTypes as ArgTypes);

    // Transform the component doc gen props with slot shorthand (mutates the component doc gen props object reference)
    transformComponentDocGenProps(component);

    // Transform the subcomponents doc gen props with slot shorthand
    // (mutates the subcomponents doc gen props object reference)
    if (story.subcomponents) {
      Object.values(story.subcomponents).forEach(transformComponentDocGenProps);
    }
  }

  return { component, hasArgAsSlot, hasArgAsProp, argAsProp };
}

const AdditionalApiDocs: React.FC<{ children: React.ReactElement | React.ReactElement[] }> = ({ children }) => {
  const styles = useStyles();
  return (
    <div className={styles.additionalInfo}>
      <div className={styles.additionalInfoMessage}>
        <InfoFilled className={styles.additionalInfoIcon} />
        <div className={styles.infoIcon}>{children}</div>
      </div>
    </div>
  );
};
// A story that renders from its args (`render(args)`, not `() => …`), so its
// table can be Controls. Text args may start unset: the story then shows its
// sample text in the toolbar's language.
const takesArgs = (story: PrimaryStory) =>
  story.originalStoryFn.length > 0 && !story.parameters?.controls?.disable;

const RenderArgsTable = ({
  story,
  hideArgsTable,
  showSlotsApi,
  showNativePropsApi,
}: {
  story: PrimaryStory;
  hideArgsTable: boolean;
  showSlotsApi?: boolean;
  showNativePropsApi?: boolean;
}) => {
  const { component, hasArgAsProp, hasArgAsSlot, argAsProp } = withSlotEnhancer(story, {
    slotsApi: showSlotsApi,
    nativePropsApi: showNativePropsApi,
  });
  const styles = useStyles();

  return hideArgsTable ? null : (
    <>
      <div className={styles.additionalInfoWrapper}>
        {takesArgs(story) ? <Controls of={story.moduleExport} /> : <ArgTypes of={component} />}
        {Object.entries(story.subcomponents ?? {}).map(([name, subcomponent]) => (
          <React.Fragment key={name}>
            <HeaderMdx as="h3" id={nameToHash(name)}>
              {name}
            </HeaderMdx>
            <ArgTypes of={subcomponent} />
          </React.Fragment>
        ))}
        {hasArgAsProp && (
          <AdditionalApiDocs>
            <p>
              <b>
                Native props are supported <span role="presentation">🙌</span>
                <br />
              </b>
              <span>
                All HTML attributes native to the
                {getNativeElementsList(argAsProp!)}, including all <code>aria-*</code> and <code>data-*</code>{' '}
                attributes, can be applied as native props on this component.
              </span>
            </p>
          </AdditionalApiDocs>
        )}
        {hasArgAsSlot && (
          <AdditionalApiDocs>
            <p>
              <b>
                Customizing components with slots <span role="presentation">🙌</span>
              </b>
              <br />
              <span>
                Slots in Fluent UI React components are designed to be modified or replaced, providing a flexible
                approach to customizing components. Each slot is exposed as a top-level prop and can be filled with
                primitive values, JSX/TSX, props objects, or render functions. This allows for more dynamic and reusable
                component structures, similar to slots in other frameworks.{' '}
                <Link href="https://storybooks.fluentui.dev/react/?path=/docs/concepts-developer-customizing-components-with-slots--docs">
                  Customizing components with slots{' '}
                </Link>
              </span>
            </p>
          </AdditionalApiDocs>
        )}
      </div>
    </>
  );
};

const RenderPrimaryStory = ({
  primaryStory,
  skipPrimaryStory,
}: {
  primaryStory: PrimaryStory;
  skipPrimaryStory: boolean;
}) => {
  const styles = useStyles();
  return skipPrimaryStory ? null : (
    <>
      <hr className={styles.divider} />
      <HeaderMdx as="h3" id={nameToHash(primaryStory.name)}>
        {primaryStory.name}
      </HeaderMdx>
      <Primary />
    </>
  );
};

const RenderStories = (_props: { stories: PrimaryStory[]; skipPrimaryStory?: boolean }) => (
  <Stories includePrimary={false} title={<></>} />
);

export type FluentDocsPageProps = {
  /**
   * Render the primary-story section (divider + h3 anchor heading + canvas).
   * Defaults to the addon's built-in `RenderPrimaryStory`. Pass a custom
   * component to swap the canvas/source rendering (e.g. wrap in `<Anchor>`,
   * use a custom source panel) while keeping the rest of the docs page chrome.
   */
  renderPrimaryStory?: typeof RenderPrimaryStory;
  /**
   * Render the props table. Defaults to the addon's built-in `RenderArgsTable`,
   * which runs `withSlotEnhancer` and adds the slot/native-props info cards.
   */
  renderArgsTable?: typeof RenderArgsTable;
  /**
   * Render the secondary-stories section. Defaults to Storybook's `<Stories />`
   * block. When overridden, the page passes the non-primary stories so the
   * consumer can iterate (e.g. to add per-story anchors and a custom source
   * panel). The default ignores `stories` and lets `<Stories />` self-iterate.
   */
  renderStories?: typeof RenderStories;
};

export const FluentDocsPage = ({
  renderPrimaryStory = RenderPrimaryStory,
  renderArgsTable = RenderArgsTable,
  renderStories = RenderStories,
}: FluentDocsPageProps = {}): JSXElement => {
  const context = React.useContext(DocsContext);

  // Get the fluent docs page configuration from context
  const docsPageConfig = getDocsPageConfig(context);

  const stories = context.componentStories();

  const primaryStory = stories[0];
  const primaryStoryContext = context.getStoryContext(primaryStory);

  assertStoryMetaValues(primaryStory);

  const dir = primaryStoryContext.parameters?.dir ?? primaryStoryContext.globals?.[DIR_ID] ?? 'ltr';
  const locale = primaryStoryContext.globals?.[LOCALE_ID] === 'zh' ? 'zh' : 'en';
  const themes: Theme[] =
    primaryStoryContext.parameters?.fluentThemes ?? primaryStoryContext.globals?.[THEMES] ?? defaultThemes;
  const selectedTheme = themes.find(theme => theme.id === primaryStoryContext.globals![THEME_ID]);

  const hideArgsTable = Boolean(primaryStoryContext.parameters?.docs?.hideArgsTable);
  const skipPrimaryStory = Boolean(primaryStoryContext.parameters?.docs?.skipPrimaryStory);

  const videos = primaryStoryContext.parameters?.videos ?? null;
  const styles = useStyles();

  // If docs page is disabled, return Storybook's default docs page
  if (!docsPageConfig) {
    return (
      <div className="sb-unstyled">
        <Title />
        <Subtitle />
        <Description />
        {renderPrimaryStory({ primaryStory: primaryStory, skipPrimaryStory })}
        {renderArgsTable({ story: primaryStory, hideArgsTable })}
        {renderStories({ stories: stories.slice(1), skipPrimaryStory })}
      </div>
    );
  }

  // Determine what to show based on configuration
  const {
    tableOfContents: showTableOfContents,
    dirSwitcher: showDirSwitcher,
    themePicker: showThemePicker,
    copyAsMarkdown: showCopyAsMarkdown,
    argTable,
  } = docsPageConfig;

  // DEBUG
  // console.log('FluentDocsPage', context);
  // console.table(stories.map((s: StoreItem) => ({ id: s.id, kind: s.kind, name: s.name, story: s.story })));
  // console.table(
  //   Object.values((context as any).argTypes).map(arg => ({
  //     name: arg.name,
  //     description: arg.description,
  //     type: arg.table?.type?.summary ?? '?',
  //     default: arg.table?.defaultValue?.summary ?? '-',
  //   })),
  // );

  return (
    <div className="sb-unstyled">
      <Title />
      <div className={styles.wrapper}>
        <div className={styles.container}>
          {(showThemePicker || showDirSwitcher || showCopyAsMarkdown) && (
            <div className={styles.globalTogglesContainer}>
              {showThemePicker && <ThemePicker selectedThemeId={selectedTheme?.id} themes={themes} />}
              <MenuPicker
                name="Language"
                globalId={LOCALE_ID}
                value={locale}
                options={[
                  { value: 'en', label: 'English' },
                  { value: 'zh', label: '中文', lang: 'zh' },
                ]}
              />
              {showDirSwitcher && (
                <MenuPicker
                  name="Direction"
                  globalId={DIR_ID}
                  value={dir === 'rtl' ? 'rtl' : 'ltr'}
                  options={[
                    { value: 'ltr', label: 'Left to right' },
                    { value: 'rtl', label: 'Right to left' },
                  ]}
                />
              )}
              {showCopyAsMarkdown && <CopyAsMarkdownButton storyId={primaryStory.id} />}
            </div>
          )}
          <Subtitle />
          <div className={styles.description}>
            <Description />
            {videos && <VideoPreviews videos={videos} />}
          </div>
          {renderPrimaryStory({ primaryStory, skipPrimaryStory })}
          {renderArgsTable({
            story: primaryStory,
            hideArgsTable,
            showSlotsApi: argTable.slotsApi,
            showNativePropsApi: argTable.nativePropsApi,
          })}
          {renderStories({ stories: stories.slice(1), skipPrimaryStory })}
        </div>
        {showTableOfContents && (
          <div className={styles.toc}>
            <Toc stories={stories} />
          </div>
        )}
      </div>
    </div>
  );
};

function assertStoryMetaValues(story: ReturnType<DocsContextProps['componentStories']>[number]) {
  if (story.component === null) {
    throw new Error(
      [
        '🚨 Invalid Story Meta declaration:',
        `- primaryStory.component of componentId:${story.componentId} is "null"`,
        '- to resolve this error, please update "component" property value in your story definition to reference a React Component or remove it if it is not needed.',
      ].join('\n'),
    );
  }
}
