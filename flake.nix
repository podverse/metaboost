{
  description = "Metaboost dev environment (Node 26)";

  inputs = {
    nixpkgs.url = "github:nixos/nixpkgs/nixos-unstable";
    flake-utils.url = "github:numtide/flake-utils";
  };

  outputs = { self, nixpkgs, flake-utils }:
    flake-utils.lib.eachDefaultSystem (system:
      let
        pkgs = nixpkgs.legacyPackages.${system};
        buildInputs = with pkgs; [
          nodejs_26
          git
          kubectl
          kustomize
          age
          postgresql_19
          openbao
        ];
        shellHook = ''
          echo "Metaboost (Node $(node -v))"
          echo "  npm install        # install deps"
          echo "  npm run dev:api    # API"
          echo "  npm run dev:web    # Next.js app"
        '';
      in
      {
        devShells.default = pkgs.mkShell {
          inherit buildInputs shellHook;
        };
      }
    );
}
