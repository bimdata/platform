<template>
  <div class="folder-selector">
    <div class="folder-selector__head">
      <BIMDataButton
        v-show="currentFolder.id !== fileStructure.id"
        class="folder-selector__head__btn-back"
        ghost
        rounded
        icon
        :disabled="currentFolder.id === fileStructure.id"
        @click="exitFolder"
        width="13px"
      >
        <BIMDataIconArrow size="xxs" />
      </BIMDataButton>

      <div class="flex items-center">
        <BIMDataIconProject v-if="isRoot" size="xs" margin="0 6px 0 0" />
        <BIMDataIconFolder v-else size="xs" margin="0 6px 0 0" />
        <BIMDataTextbox
          class="folder-selector__head__name"
          maxWidth="180px"
          :text="currentFolder.name"
        />
      </div>
      <BIMDataButton class="folder-selector__head__btn-close" ghost rounded icon @click="close">
        <BIMDataIconClose size="xxs" />
      </BIMDataButton>
    </div>
    <div v-if="context === 'upload'" class="folder-selector__hint">
      {{
        isSelectable(fileStructure)
          ? $t("FolderSelector.uploadHint")
          : $t("FolderSelector.uploadHintNoRootPermission")
      }}
    </div>
    <div class="folder-selector__body">
      <div
        class="folder-selector__body__item"
        v-for="file of displayedFiles"
        :key="file.id"
        :class="{
          folder: isFolder(file),
          selected: selectedFolder && selectedFolder.id === file.id,
          'read-only': isFolder(file) && !isSelectable(file),
        }"
        @click="selectFolder(file)"
        @dblclick="enterFolder(file)"
      >
        <span class="folder-selector__body__item__icon flex">
          <BIMDataIconReadonlyFolder v-if="isFolder(file) && !isSelectable(file)" size="xs" />
          <BIMDataIconFolder v-else-if="isFolder(file)" size="xs" />
          <BIMDataFileIcon v-else :fileName="file.file_name" :size="13" />
        </span>
        <BIMDataTextbox
          class="folder-selector__body__item__name"
          :text="file.name"
          :tooltip="false"
        />
        <BIMDataIconChevron
          v-if="isFolder(file)"
          size="xxs"
          @click.stop="enterFolder(file)"
          class="btn"
        />
      </div>
      <div v-show="displayedFiles.length === 0" class="folder-selector__body__placeholder">
        <BIMDataIconFolderOpen
          class="folder-selector__body__placeholder__icon"
          size="xxxl"
          margin="0 0 25px 0px"
        />
        <div>{{ $t("t.emptyFolder") }}</div>
      </div>
    </div>
    <div class="folder-selector__footer">
      <div class="folder-selector__footer__text" :class="{ visibility: selectedFolder }">
        {{ $t("FolderSelector.selectedFolder") }}:
        <BIMDataTextbox
          style="font-weight: bold"
          width="auto"
          maxWidth="calc(100% - 130px)"
          :text="selectedFolder ? selectedFolder.name : ''"
        />
      </div>
      <BIMDataButton
        class="folder-selector__footer__btn-submit"
        width="100px"
        color="primary"
        fill
        radius
        @click="submit"
        :disabled="isSubmitDisabled"
      >
        {{
          context === "upload"
            ? $t("FolderSelector.uploadHere")
            : selectedFolder
              ? $t("t.validate")
              : $t("FolderSelector.moveHere")
        }}
      </BIMDataButton>
    </div>
  </div>
</template>

<script>
import { computed, ref, watch } from "vue";
import { useFiles } from "../../../../state/files.js";
import { useUser } from "../../../../state/user.js";
import { isFolder } from "../../../../utils/file-structure.js";

export default {
  props: {
    project: {
      type: Object,
      required: true,
    },
    fileStructure: {
      type: Object,
      required: true,
    },
    files: {
      type: Array,
      default: () => [],
    },
    initialFolder: {
      type: Object,
      required: true,
    },
    context: {
      type: String,
      default: "move",
      validator: (value) => ["move", "upload"].includes(value),
    },
  },
  emits: ["close", "folder-selected"],
  setup(props, { emit }) {
    const { hasAdminPerm } = useUser();
    const { fileStructureHandler: handler } = useFiles();

    const folderPath = ref([]);
    const currentFolder = ref(null);
    const selectedFolder = ref(null);

    const isUpload = computed(() => props.context === "upload");

    const isRoot = computed(() => currentFolder.value?.id === props.fileStructure.id);

    // In upload context, all folders are displayed so that the user can navigate
    // to a writable one, but only writable folders can be selected.
    const isSelectable = (folder) => !isUpload.value || hasAdminPerm(props.project, folder);

    const displayedFiles = computed(() =>
      handler
        .children(currentFolder.value)
        .filter(
          (child) =>
            !props.files.some((f) => child.id === f.id) &&
            ((isUpload.value && isFolder(child)) || hasAdminPerm(props.project, child)),
        )
        .sort((a, b) => {
          if (isFolder(a) && !isFolder(b)) return -1;
          if (!isFolder(a) && isFolder(b)) return 1;

          return a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1;
        }),
    );

    const isAllowedToMoveFile = computed(() => {
      const activeFolder = (selectedFolder.value || currentFolder.value).id;
      return props.files.some((f) => activeFolder === f.parent_id);
    });

    const isSubmitDisabled = computed(
      () => isAllowedToMoveFile.value || !isSelectable(selectedFolder.value || currentFolder.value),
    );

    const set = () => {
      currentFolder.value = props.initialFolder;
      folderPath.value = handler.ancestors(currentFolder.value);
      selectedFolder.value = null;
    };

    const close = () => {
      set();
      emit("close");
    };

    const submit = () => {
      if (selectedFolder.value) {
        emit("folder-selected", selectedFolder.value);
      } else {
        emit("folder-selected", currentFolder.value);
      }
      close();
    };

    const enterFolder = (folder) => {
      if (!isFolder(folder)) return;

      folderPath.value.push(currentFolder.value);
      currentFolder.value = folder;
      selectedFolder.value = null;
    };

    const exitFolder = () => {
      currentFolder.value = folderPath.value.pop();
    };

    const selectFolder = (folder) => {
      if (!isFolder(folder) || !isSelectable(folder)) return;

      if (selectedFolder.value && selectedFolder.value.id === folder.id) {
        selectedFolder.value = null;
      } else {
        selectedFolder.value = folder;
      }
    };

    watch(
      () => props.initialFolder,
      () => set(),
      { immediate: true },
    );

    return {
      // References
      folderPath,
      displayedFiles,
      currentFolder,
      selectedFolder,
      // Methods
      close,
      enterFolder,
      exitFolder,
      selectFolder,
      submit,
      isFolder,
      isRoot,
      isSelectable,
      isSubmitDisabled,
    };
  },
};
</script>

<style scoped lang="scss" src="./FolderSelector.scss"></style>
