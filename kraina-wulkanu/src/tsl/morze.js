/* TSL: przeniesione z wersji WebGL 2 */
import { Fn, vec2, dFdx, dFdy, If, vec4, length, vec3, normalize, float, max, min, clamp, log2, sub, mul, mix, dot, add, smoothstep, sqrt, pow, exp, ivec2, reflect, abs, Loop, Break, step } from 'three/tsl';
import { hL, uMz, uO, uPix, uMs, uFs_g, uFd_g, uMg0, uMk0, uTm, uD_s, uOv, uKs, lind, uDe_f, uRes, uSc_s, uZo, uCh, uOr_l } from '../dane.js';
import { mzO, dnoM, przW, osl, brT, prz, dob, lace } from './przyboj.js';
import { iu, hgt, inn } from './teren.js';
import { vn } from './szum.js';
import { sunSh } from './swiatlo.js';
import { sunT, irr, air, irr0, PI } from './atmosfera.js';
import { zorza } from './zorza.js';
import { chK, cbR } from './chmury.js';
import { hs } from './kafelki.js';


export const morzF = /*@__PURE__*/ Fn( ( [ vP, vL, q, px, sc, w ] ) => {

	const qx = vec2( dFdx( q ) ).toVar(), qy = vec2( dFdy( q ) ).toVar();

	If( mzO( vP.xy ).lessThan( .5 ), () => {

		return vec4( 0., 0., 0., - 1. );

	} );

	If( length( q.sub( vec2( 19235., - 13400. ) ) ).lessThan( 900. ).and( hL( iu( q ) ).greaterThan( uMz.x.add( .05 ) ) ), () => {

		return vec4( 0., 0., 0., - 1. );

	} );

	const d = vec3( normalize( vP.sub( uO ) ) ).toVar();
	const fp = float( vL.mul( uPix ) ).toVar();
	const lv = float( max( d.z.negate(), .02 ) ).toVar();
	const fg = float( min( length( vec4( qx, qy ) ), fp.mul( 24. ) ) ).toVar();
	const zb = float( dnoM( q, clamp( log2( fp.mul( .6 ) ).add( 1. ), 0., 6. ) ) ).toVar();
	const h = float( uMz.x.sub( zb ) ).toVar();
	const hd = float( max( h, 0. ) ).toVar();
	const pw = float( przW( q, hd ) ).toVar();
	const a0 = float( sub( 1., mul( .95, pw ) ).mul( clamp( hd.div( mul( .6, uMs.z ).add( .5 ) ), 0., 1. ) ) ).toVar(), a1 = float( mix( 1., .55, pw ).mul( clamp( hd.div( mul( .35, uMs.z ).add( .6 ) ), 0., 1. ) ) ).toVar(), a2 = float( clamp( hd.div( .4 ), 0., 1. ) ).toVar();
	const ol = float( osl( q ) ).toVar();
	a0.mulAssign( mix( .03, 1., ol ) );
	a1.mulAssign( mix( .05, 1., ol ) );
	a2.mulAssign( mix( .30, 1., ol ) );
	const s0 = vec4( uFs_g( q.div( 1531. ), 0., qx.div( 1531. ), qy.div( 1531. ) ) ).toVar(), s1 = vec4( uFs_g( q.div( 233. ), 1., qx.div( 233. ), qy.div( 233. ) ) ).toVar(), s2 = vec4( uFs_g( q.div( 31. ), 2., qx.div( 31. ), qy.div( 31. ) ) ).toVar();
	const e0 = float( uFd_g( q.div( 1531. ), 0., qx.div( 1531. ), qy.div( 1531. ) ).a ).toVar(), e1 = float( uFd_g( q.div( 233. ), 1., qx.div( 233. ), qy.div( 233. ) ).a ).toVar(), e2 = float( uFd_g( q.div( 31. ), 2., qx.div( 31. ), qy.div( 31. ) ).a ).toVar();
	const g = vec2( s0.xy.mul( a0 ).add( s1.xy.mul( a1 ) ).add( s2.xy.mul( a2 ) ) ).toVar();
	const va = float( max( e0.sub( dot( s0.xy, s0.xy ) ), 0. ).mul( a0 ).mul( a0 ).add( max( e1.sub( dot( s1.xy, s1.xy ) ), 0. ).mul( a1 ).mul( a1 ) ).add( max( e2.sub( dot( s2.xy, s2.xy ) ), 0. ).mul( a2 ).mul( a2 ) ).add( .0010 ).add( mul( .0021, uMs.w ).mul( a2 ) ) ).toVar();
	const qw = vec2( dot( q, uMg0.zw ), dot( q, vec2( uMg0.w.negate(), uMg0.z ) ) ).toVar();
	const fo = float( max( s0.a.mul( a0 ), s1.a.mul( a1 ).mul( .85 ) ).mul( add( .45, mul( .95, vn( qw.div( vec2( 46., 17. ) ) ) ) ) ) ).toVar(), swi = float( 0. ).toVar(), zal = float( 0. ).toVar(), fil = float( 9. ).toVar();
	const b = vec4( 0. ).toVar();

	If( pw.greaterThan( .001 ), () => {

		const T = float( brT( q ) ).toVar();
		b.assign( prz( q, T, hd ) );

		If( fp.lessThan( 4. ), () => {

			const e = float( add( .35, fp.mul( .8 ) ) ).toVar();
			const qa = vec2( q.add( vec2( e, 0. ) ) ).toVar(), qb = vec2( q.add( vec2( 0., e ) ) ).toVar();
			const ha = float( max( uMz.x.sub( hgt( qa, 0. ) ), 0. ) ).toVar(), hb = float( max( uMz.x.sub( hgt( qb, 0. ) ), 0. ) ).toVar();
			g.addAssign( vec2( prz( qa, brT( qa ), ha ).x.sub( b.x ), prz( qb, brT( qb ), hb ).x.sub( b.x ) ).div( e ).mul( pw ).mul( smoothstep( 0., .35, h ) ) );

		} );

		fo.assign( max( fo, b.y.mul( pw ) ) );
		zal.assign( b.z.mul( pw ) );

		If( h.lessThan( add( 1.6, uMz.z ) ), () => {

			const e = vec2( dob( q ) ).toVar();
			const f_ = float( uMz.x.add( e.x ).sub( zb ) ).toVar();

			If( h.lessThanEqual( 0. ).and( f_.lessThanEqual( 0. ) ), () => {

				return vec4( 0., 0., 0., - 1. );

			} );

			fil.assign( max( h.add( b.x ), f_.mul( .22 ) ) );
			const cz = float( smoothstep( mul( .16, uMz.z ).add( .03 ), .0, f_ ).mul( smoothstep( 1., .45, e.y ) ) ).toVar();
			const du_ = float( hgt( q, 1. ) ).toVar();
			swi.assign( max( cz, mul( .62, smoothstep( 1.9, .0, h ) ).mul( add( .55, mul( .45, smoothstep( .9, .3, e.y ) ) ) ) ) );
			fo.assign( max( fo, swi ) );
			fo.assign( max( fo, mul( .85, smoothstep( .8, 2.2, zb.sub( du_ ) ) ).mul( smoothstep( 2.6, .4, h ) ).mul( smoothstep( .3, 1.5, uMz.w ) ) ) );
			g.mulAssign( mix( .25, 1., smoothstep( .0, .6, h ) ) );

		} );

	} );

	If( uMk0.w.greaterThan( .01 ), () => {

		const u = vec2( qw.add( vec2( 0., mul( 9., vn( qw.div( 61. ) ).sub( .5 ) ) ) ) ).toVar();
		const s = float( smoothstep( .46, .78, vn( vec2( u.x.div( 70. ).sub( uTm.mul( .02 ) ), u.y.div( 3.1 ) ) ).mul( .55 ).add( vn( vec2( u.x.div( 23. ).sub( uTm.mul( .05 ) ), u.y.div( 1.1 ) ) ).mul( .45 ).mul( sub( 1., smoothstep( .4, 2., fp ) ) ) ).add( mul( .22, smoothstep( .4, 2., fp ) ) ) ) ).toVar();
		fo.assign( max( fo, s.mul( uMk0.w ).mul( .74 ).mul( add( .4, mul( 1.2, vn( qw.div( 130. ) ) ) ) ).mul( sub( 1., pw ) ) ) );

	} );

	If( fp.lessThan( .05 ), () => {

		const wd = vec2( uMg0.zw ).toVar();
		const k = float( smoothstep( .05, .012, fp ).mul( add( .25, mul( .75, smoothstep( 1., 7., uMs.w ) ) ) ) ).toVar();
		g.addAssign( uD_s( q.sub( wd.mul( uTm ).mul( .55 ) ).div( 2.3 ), 3. ).rg.mul( 2. ).sub( 1. ).mul( .55 ).add( uD_s( q.yx.add( wd.mul( uTm ).mul( .32 ) ).div( .83 ), 3. ).rg.mul( 2. ).sub( 1. ).mul( .45 ) ).mul( .075 ).mul( k ).mul( a2 ) );

	} );

	const n = vec3( normalize( vec3( g.negate(), 1. ) ) ).toVar();
	const nd = float( dot( n, d.negate() ) ).toVar();

	If( nd.lessThan( .03 ), () => {

		n.assign( normalize( n.sub( d.mul( sub( .03, nd ) ) ) ) );
		nd.assign( .03 );

	} );

	const sg = float( sqrt( va.mul( .5 ) ) ).toVar();
	const F = float( add( .02, mul( .98, pow( sub( 1., nd ), mul( 5., exp( float( - 2.69 ).mul( sg ) ) ) ) ).div( add( 1., mul( 22.7, pow( sg, 1.5 ) ) ) ) ) ).toVar();
	const sh = float( sunSh( vP.add( vec3( 0., 0., 2. ) ) ) ).toVar();
	const Es = vec3( sunT( max( vP.z, 1. ) ).mul( sh ) ).toVar(), Ek = vec3( irr( vP.z ) ).toVar();
	Ek.mulAssign( mix( .72, .48, uOv ).add( mix( .28, .62, uOv ).mul( smoothstep( - .7, .8, vP.z.sub( uMz.x ).div( uMs.z.mul( .5 ).add( .3 ) ) ) ) ) );
	const E = vec3( Es.mul( max( uKs.z, 0. ) ).mul( .85 ).add( Ek ) ).toVar();

	/* woda: barwa z glebokosci i zawiesiny, dno przez wode */

	const dsz = float( lind( uDe_f( px, 0 ).r ) ).toVar();
	const th = float( max( dsz.sub( w ).mul( vL ).div( w ), 0. ) ).toVar();
	const so = vec2( sc.add( vec2( g.x, g.y.negate() ).mul( min( th.mul( .05 ), 1. ) ).mul( .045 ).div( max( vL.mul( .02 ), 1. ) ) ) ).toVar();
	const d2 = float( lind( uDe_f( ivec2( clamp( so, vec2( 0. ), vec2( .9999 ) ).mul( uRes ) ), 0 ).r ) ).toVar();

	If( d2.lessThan( w ), () => {

		so.assign( sc );
		d2.assign( dsz );

	} );

	th.assign( max( d2.sub( w ).mul( vL ).div( w ), 0. ) );

	If( d2.greaterThan( 2.3e5 ), () => {

		th.assign( 1e4 );

	} );

	const dep = float( min( th.mul( lv ), hd.add( 3. ) ) ).toVar();
	const zaw = float( smoothstep( 9., 1., hd ).mul( inn( q ) ) ).toVar();
	const mac = float( zaw.mul( add( .25, mul( .75, smoothstep( .5, 3., uMz.w ) ) ) ) ).toVar();
	const K = vec3( mix( vec3( .36, .075, .045 ), vec3( .42, .17, .15 ), mac ) ).toVar();
	const Tw = vec3( exp( K.negate().mul( th.mul( .6 ).add( dep.mul( .7 ) ) ) ) ).toVar();
	const wc = vec3( mix( vec3( .0040, .0215, .0360 ), vec3( .0100, .0560, .0600 ), smoothstep( 38., 6., hd ).mul( inn( q ) ) ) ).toVar();
	wc.assign( mix( wc, vec3( .115, .105, .072 ), mac.mul( .62 ) ) );
	wc.assign( mix( wc, vec3( .022, .046, .050 ), smoothstep( 10., 30., uMs.w ).mul( .6 ) ) );

	If( true, () => {

		const l = float( length( q.sub( vec2( 19235., - 13400. ) ) ).add( mul( 900., vn( q.div( 870. ) ).sub( .5 ) ) ).add( mul( 420., vn( q.div( 260. ) ).sub( .5 ) ) ) ).toVar();
		const mu = float( smoothstep( 5844., 3344., l ).mul( inn( q ) ) ).toVar();
		K.assign( mix( K, vec3( .50, .27, .26 ), mu.mul( .85 ) ) );
		wc.assign( mix( wc, mix( vec3( .052, .072, .056 ), vec3( .092, .094, .058 ), smoothstep( 300., 2600., l ) ), mu.mul( .88 ) ) );
		Tw.assign( exp( K.negate().mul( th.mul( .6 ).add( dep.mul( .7 ) ) ) ) );

	} );

	const up = float( max( vP.z.sub( uMz.x ), 0. ) ).toVar();
	const prs = float( pow( clamp( dot( normalize( vec3( d.xy, 0. ).add( vec3( 1e-5 ) ) ), normalize( vec3( uKs.xy, 0. ).add( vec3( 1e-5 ) ) ) ), 0., 1. ), 3. ).mul( smoothstep( .75, .12, uKs.z ) ) ).toVar();
	const sss = float( up.div( uMs.z.mul( .5 ).add( .4 ) ).mul( add( .25, mul( 1.5, prs ) ) ).mul( smoothstep( .0, .35, length( g ) ) ) ).toVar();
	wc.addAssign( vec3( .006, .040, .034 ).mul( min( sss, 1.6 ) ).add( vec3( .010, .050, .040 ).mul( smoothstep( .35, .75, b.w ) ).mul( smoothstep( .2, 1.2, b.x ) ).mul( pw ) ) );
	const bed = vec3( uSc_s( so ).rgb ).toVar();
	const c = vec3( bed.mul( Tw ).add( wc.mul( E ).mul( sub( 1., Tw ) ) ) ).toVar();

	/* odbicie nieba, chmur i brzegu */

	const rr = vec3( reflect( d, normalize( vec3( g.negate().mul( mix( 1., .6, clamp( sg.mul( 3. ), 0., 1. ) ) ).mul( mix( 1., .22, smoothstep( .15, 3.5, fp ) ) ), 1. ) ) ) ).toVar();
	rr.z.assign( max( abs( rr.z ), .006 ).add( sg.mul( .55 ) ) );
	rr.assign( normalize( rr ) );
	const rc = vec3( air( rr, 3e5, 9, 0. ).get( 'L' ) ).toVar();

	If( uZo.x.greaterThan( .002 ), () => {

		rc.addAssign( zorza( rr, .5, 8 ) );

	} );

	If( uCh.x.greaterThan( .01 ), () => {

		const tc = float( uCh.z.add( 250. ).sub( vP.z ).div( max( rr.z, .03 ) ) ).toVar();
		const kc = float( chK( vP.xy.add( rr.xy.mul( tc ) ) ) ).toVar();
		const ac = float( sub( 1., exp( kc.negate().mul( kc ).mul( 5. ).mul( uCh.y ) ) ).mul( smoothstep( 1.2e5, 4.5e4, tc ) ) ).toVar();
		ac.assign( max( ac, mul( .92, uOv ) ) );

		If( true, () => {

			const cb = float( mul( .5, cbR( vP, rr ) ) ).toVar();
			ac.assign( max( ac, cb ) );
			kc.assign( max( kc, cb.mul( .9 ) ) );

		} );

		rc.assign( mix( rc, sunT( 4600. ).mul( add( .03, mul( .16, exp( kc.negate().mul( 2.6 ).mul( uCh.y ) ) ) ) ).add( irr0( 4000. ).mul( mix( .24, .15, uOv ) ) ).mul( mix( 1., add( .42, mul( 1.15, rr.z ) ), uOv ) ), ac ) );

	} );

	If( inn( q ).greaterThan( .0 ).and( vL.lessThan( 9000. ) ), () => {

		const t = float( add( 6., fp.mul( 20. ) ) ).toVar(), hit = float( - 1. ).toVar();

		Loop( 15, () => {

			const e = vec3( vP.add( rr.mul( t ) ) ).toVar();

			If( e.z.greaterThan( 1500. ), () => {

				Break();

			} );

			If( e.z.lessThan( hgt( e.xy, clamp( log2( t.mul( .03 ) ), 0., 5. ) ) ), () => {

				hit.assign( t );
				Break();

			} );

			t.mulAssign( 1.55 );

		} );

		If( hit.greaterThan( 0. ), () => {

			const e = vec3( vP.add( rr.mul( hit ) ) ).toVar();
			const a4 = vec4( uOr_l( iu( e.xy ), clamp( log2( hit.mul( .006 ) ), 0., 5. ) ) ).toVar();
			const al = vec3( a4.rgb.mul( a4.rgb ) ).toVar();
			rc.assign( mix( rc, al.div( PI ).mul( sunT( e.z ).mul( max( uKs.z.mul( .7 ).add( .15 ), 0. ) ).mul( sunSh( e.add( vec3( 0., 0., 14. ) ) ) ).add( irr( e.z ).mul( .8 ) ).add( vec3( .004, .006, .009 ) ) ), smoothstep( 9000., 5000., vL ) ) );

		} );

	} );

	const hv = vec3( normalize( uKs.sub( d ) ) ).toVar();
	const sv = float( max( va, .0008 ) ).toVar();
	const hs = vec2( hv.xy.div( max( hv.z, .05 ) ).add( g ) ).toVar();
	const D = float( exp( dot( hs, hs ).negate().div( sv ) ).div( PI.mul( sv ).mul( pow( max( hv.z, .05 ), 4. ) ) ) ).toVar();
	const Fh = float( add( .02, mul( .98, pow( sub( 1., clamp( dot( d.negate(), hv ), 0., 1. ) ), 5. ) ) ) ).toVar();
	const sp = vec3( Es.mul( min( D.mul( Fh ).div( mul( 4., max( nd, .12 ) ) ), 60. ) ).mul( smoothstep( 0., .03, uKs.z ) ).mul( sub( 1., mul( .98, uOv ) ) ) ).toVar();
	c.assign( mix( c, rc, clamp( F, 0., 1. ) ).add( sp ) );

	/* piana */

	const la = float( lace( q.sub( uMg0.zw.mul( uTm ).mul( .12 ) ), fp ) ).toVar();
	const far = float( smoothstep( .6, 6., fp ) ).toVar();
	const m = float( mix( smoothstep( sub( 1.06, fo.mul( .96 ) ), sub( 1.27, fo.mul( .80 ) ), la.add( .14 ) ), fo.mul( fo ).mul( .62 ), far ) ).toVar();
	m.assign( max( m, zal.mul( .95 ).mul( smoothstep( .15, .6, la.add( zal.mul( .4 ) ) ) ) ) );
	m.mulAssign( step( .012, fo ) );
	const fc = vec3( vec3( .80, .83, .84 ).mul( add( .72, mul( .42, la ) ) ).div( PI ).mul( Es.mul( max( dot( n, uKs ).mul( .6 ).add( mul( .4, uKs.z ) ), 0. ) ).add( Ek.mul( 1.05 ) ).add( vec3( .012, .016, .022 ) ) ) ).toVar();
	c.assign( mix( c, fc, clamp( m, 0., 1. ).mul( mix( 1., .9, far ) ) ) );
	c.assign( mix( bed, c, smoothstep( 0., .045, min( fil, th.mul( lv ).add( mul( .02, step( .02, m ) ) ) ) ) ) );

	return vec4( c, vL );

}, { vP: 'vec3', vL: 'float', q: 'vec2', px: 'ivec2', sc: 'vec2', w: 'float', return: 'vec4' } );
