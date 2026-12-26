# shellcheck shell=bash
# Deploys a stack through a change set, so that what is about to happen is always seen first. Needs lib/aws.sh.

changes=$private/changes.json
change_set='' # one that is waiting to be carried out
change_set_of=() # its region and stack

# stack_status REGION STACK prints "none" for a stack that does not exist.
stack_status() {
  local answer
  if answer=$(aws_in "$1" cloudformation describe-stacks --stack-name "$2" --query 'Stacks[0].StackStatus' --output text 2>&1); then
    echo "$answer"
  elif grep -q 'does not exist' <<<"$answer"; then
    echo none
  else
    die "could not look up $2: $answer"
  fi
}

# server_effect says what the change set would do to the game server: none, new, replaced or restarted. Anything unclear
# counts as a restart.
server_effect() {
  jq -r '[.Changes[].ResourceChange | select(.LogicalResourceId == "Server")
          | if .Action == "Add" then "new"
            elif .Action == "Remove" or .Replacement == "True" then "replaced"
            elif .Scope == ["Tags"] then "none"
            else "restarted" end][0] // "none"' "$changes"
}

# never_created STATUS is true if the stack has not yet come up once, so it holds nothing worth keeping.
never_created() { [[ $1 =~ ^(none|REVIEW_IN_PROGRESS|ROLLBACK_COMPLETE|ROLLBACK_FAILED)$ ]]; }

# refuse_unready STACK STATUS stops if the stack cannot be created or changed as it is.
refuse_unready() {
  case $2 in
    REVIEW_IN_PROGRESS) ;;
    ROLLBACK_COMPLETE | ROLLBACK_FAILED) die "$1 never finished being created. Read why, delete it, then try again" ;;
    *_IN_PROGRESS | *_FAILED) die "$1 is at $2. Sort that out in the console first" ;;
  esac
}

# prepare_stack REGION STACK TEMPLATE leaves the change set in $changes, or $change_set empty if there is nothing to do.
prepare_stack() {
  local region=$1 stack=$2 template=$3 status kind=UPDATE
  status=$(stack_status "$region" "$stack")
  refuse_unready "$stack" "$status"
  if never_created "$status"; then kind=CREATE; fi
  change_set=tgw-$(date +%s)
  change_set_of=("$region" "$stack")
  aws_in "$region" cloudformation create-change-set --stack-name "$stack" --change-set-name "$change_set" \
    --change-set-type "$kind" --template-body "file://$template" --parameters "file://$parameters" \
    --capabilities CAPABILITY_NAMED_IAM --tags "Key=Project,Value=$PROJECT" >/dev/null
  aws_in "$region" cloudformation wait change-set-create-complete --stack-name "$stack" --change-set-name "$change_set" \
    2>/dev/null || true # a set with no changes counts as failed, so the status decides
  aws_in "$region" cloudformation describe-change-set --stack-name "$stack" --change-set-name "$change_set" \
    --output json >"$changes"
  if [ "$(jq -r .Status "$changes")" != CREATE_COMPLETE ]; then
    drop_change_set
    jq -r .StatusReason "$changes" | grep -Eq "didn't contain changes|No updates are to be performed" ||
      die "$(jq -r .StatusReason "$changes")"
    say "$stack is already up to date."
    return
  fi
  say "Changes to $stack:"
  jq -r '.Changes[].ResourceChange | "  \(.Action)\t\(.LogicalResourceId)\t\(.ResourceType)" +
         (if .Replacement == "True" then "\tREPLACED" elif .Replacement == "Conditional" then "\tmay be replaced" else "" end)' "$changes"
}

drop_change_set() {
  [ -n "$change_set" ] || return 0
  aws_in "${change_set_of[0]}" cloudformation delete-change-set --stack-name "${change_set_of[1]}" \
    --change-set-name "$change_set" >/dev/null || true
  change_set=''
}

# carry_out does what prepare_stack prepared.
carry_out() {
  local region=${change_set_of[0]} stack=${change_set_of[1]} finished='stack-update-complete'
  if [ "$(stack_status "$region" "$stack")" = REVIEW_IN_PROGRESS ]; then finished='stack-create-complete'; fi
  aws_in "$region" cloudformation execute-change-set --stack-name "$stack" --change-set-name "$change_set" >/dev/null
  change_set=''
  say "Working on $stack. This can take up to half an hour."
  if ! aws_in "$region" cloudformation wait "$finished" --stack-name "$stack"; then
    aws_in "$region" cloudformation describe-stack-events --stack-name "$stack" --max-items 60 --output text \
      --query "StackEvents[?contains(ResourceStatus, 'FAILED')].[LogicalResourceId, ResourceStatusReason]" >&2 || true
    die "$stack did not finish; it is at $(stack_status "$region" "$stack")"
  fi
  say "$stack is done."
}
